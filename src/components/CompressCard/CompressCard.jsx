import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { animate, stagger } from 'animejs'
import {
  Archive,
  CheckCircle2,
  Download,
  FileArchive,
  FileText,
  Image as ImageIcon,
  RotateCcw,
  SlidersHorizontal,
  UploadCloud,
  X,
} from 'lucide-react'
import { compressImageFile, createZipBlob, formatBytes } from '../../utils/compressor'
import styles from './CompressCard.module.css'

const IMAGE_FORMATS = [
  { id: 'image/webp', label: 'WebP' },
  { id: 'image/jpeg', label: 'JPEG' },
  { id: 'image/png', label: 'PNG' },
]

const WIDTH_PRESETS = [
  { value: 0, label: 'Original' },
  { value: 1920, label: '1920px' },
  { value: 1280, label: '1280px' },
  { value: 800, label: '800px' },
]

function isImageFile(file) {
  return Boolean(file?.type?.startsWith('image/'))
}

export default function CompressCard({ open, onClose }) {
  const [files, setFiles] = useState([])
  const [mode, setMode] = useState('image')
  const [format, setFormat] = useState('image/webp')
  const [quality, setQuality] = useState(75)
  const [maxWidth, setMaxWidth] = useState(1920)
  const [dragging, setDragging] = useState(false)
  const [working, setWorking] = useState(false)
  const [error, setError] = useState('')
  const [previewUrl, setPreviewUrl] = useState('')
  const [result, setResult] = useState(null)

  const fileInputRef = useRef(null)
  const workspaceRef = useRef(null)
  const modePanelRef = useRef(null)
  const resultStatRef = useRef(null)
  const titleId = useId()

  const singleImage = files.length === 1 && isImageFile(files[0])
  const totalOriginalSize = files.reduce((sum, file) => sum + (file.size || 0), 0)

  const acceptFiles = useCallback((incoming) => {
    const nextFiles = Array.from(incoming || []).filter(Boolean)
    if (nextFiles.length === 0) return
    setFiles(nextFiles)
    setMode(nextFiles.length === 1 && isImageFile(nextFiles[0]) ? 'image' : 'zip')
    setError('')
  }, [])

  useEffect(() => {
    if (!open) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }
    const onPaste = (event) => {
      const pastedFiles = Array.from(event.clipboardData?.files || [])
      if (pastedFiles.length > 0) {
        acceptFiles(pastedFiles)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    window.addEventListener('paste', onPaste)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('paste', onPaste)
    }
  }, [open, onClose, acceptFiles])

  useEffect(() => {
    if (!singleImage) {
      setPreviewUrl('')
      return undefined
    }
    const url = URL.createObjectURL(files[0])
    setPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [files, singleImage])

  useEffect(() => {
    if (!result?.url) return undefined
    return () => URL.revokeObjectURL(result.url)
  }, [result])

  // Smooth entrance only when switching from empty dropzone to a loaded file workspace
  const hasFiles = files.length > 0
  useEffect(() => {
    if (!open || !hasFiles || !workspaceRef.current) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduceMotion) return
    const blocks = workspaceRef.current.querySelectorAll('[data-compress-block]')
    if (!blocks.length) return
    animate(blocks, {
      opacity: [0, 1],
      translateY: [10, 0],
      duration: 340,
      delay: stagger(45),
      ease: 'outCubic',
    })
  }, [open, hasFiles])

  // Smooth crossfade when switching between Optimize Image and ZIP Archive tabs
  useEffect(() => {
    if (!open || !hasFiles || !modePanelRef.current) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduceMotion) return
    animate(modePanelRef.current, {
      opacity: [0.35, 1],
      translateY: [6, 0],
      duration: 260,
      ease: 'outCubic',
    })
  }, [mode, open, hasFiles])

  // Smooth settle on result numbers without disturbing card height
  useEffect(() => {
    if (!result || !resultStatRef.current) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduceMotion) return
    animate(resultStatRef.current, {
      opacity: [0.7, 1],
      scale: [0.98, 1],
      duration: 240,
      ease: 'outCubic',
    })
  }, [result])

  useEffect(() => {
    if (files.length === 0) {
      setResult(null)
      setError('')
      setWorking(false)
      return undefined
    }

    let cancelled = false
    setWorking(true)
    setError('')

    const run = async () => {
      try {
        const output =
          mode === 'image' && singleImage
            ? await compressImageFile(files[0], {
                quality: quality / 100,
                format,
                maxWidth,
              })
            : await createZipBlob(files)

        if (cancelled) return
        const downloadUrl = URL.createObjectURL(output.blob)
        setResult({
          url: downloadUrl,
          name: output.name,
          size: output.blob.size,
          width: output.width,
          height: output.height,
          originalWidth: output.originalWidth,
          originalHeight: output.originalHeight,
        })
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || 'Compression failed for this file')
        }
      } finally {
        if (!cancelled) setWorking(false)
      }
    }

    const timer = setTimeout(run, mode === 'image' ? 120 : 40)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [files, mode, format, quality, maxWidth, singleImage])

  const handleReset = () => {
    setFiles([])
    setResult(null)
    setError('')
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleDownload = () => {
    if (!result?.url) return
    const link = document.createElement('a')
    link.href = result.url
    link.download = result.name
    document.body.appendChild(link)
    link.click()
    link.remove()
  }

  if (!open) return null

  const savedBytes = result ? totalOriginalSize - result.size : 0
  const savedPercent =
    result && totalOriginalSize > 0
      ? Math.round((savedBytes / totalOriginalSize) * 100)
      : 0
  const ratioWidth =
    result && totalOriginalSize > 0
      ? Math.max(4, Math.min(100, Math.round((result.size / totalOriginalSize) * 100)))
      : 100

  return createPortal(
    <div
      className={styles.backdrop}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section className={styles.card} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <header className={styles.header}>
          <div className={styles.headerTitle}>
            <span className={styles.wantedLabel} id={titleId}>
              WANTED
            </span>
            <span className={styles.subLabel}>FILE & IMAGE COMPRESSOR</span>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            aria-label="Close compressor settings"
            onClick={onClose}
          >
            <X size={16} strokeWidth={2.2} />
          </button>
        </header>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          className={styles.hiddenInput}
          onChange={(event) => acceptFiles(event.target.files)}
        />

        {files.length === 0 ? (
          <button
            type="button"
            className={`${styles.dropzone} ${dragging ? styles.dropzoneActive : ''}`}
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(event) => {
              event.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault()
              setDragging(false)
              acceptFiles(event.dataTransfer?.files)
            }}
          >
            <span className={styles.dropIcon}>
              <UploadCloud size={26} strokeWidth={1.8} />
            </span>
            <span className={styles.dropTitle}>Upload Image or Any File</span>
            <span className={styles.dropHint}>
              Click, drop, or paste (Ctrl+V) · PNG, JPG, WebP, PDF, Docs, Multiple files
            </span>
          </button>
        ) : (
          <div ref={workspaceRef} className={styles.workspace}>
            <div data-compress-block className={styles.fileSummary}>
              {previewUrl ? (
                <img src={previewUrl} alt={files[0].name} className={styles.thumb} />
              ) : (
                <span className={styles.fileBadge} aria-hidden="true">
                  {files.length > 1 ? <FileArchive size={20} /> : <FileText size={20} />}
                </span>
              )}

              <div className={styles.fileMeta}>
                <p className={styles.fileName}>
                  {files.length === 1 ? files[0].name : `${files.length} files selected`}
                </p>
                <p className={styles.fileInfo}>
                  Original: <strong>{formatBytes(totalOriginalSize)}</strong>
                  {result?.originalWidth ? ` · ${result.originalWidth}×${result.originalHeight}` : ''}
                </p>
              </div>

              <button
                type="button"
                className={styles.resetBtn}
                title="Choose different file"
                aria-label="Choose different file"
                onClick={handleReset}
              >
                <RotateCcw size={14} />
              </button>
            </div>

            {singleImage ? (
              <div
                data-compress-block
                className={styles.modeSwitch}
                role="tablist"
                aria-label="Compression mode"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'image'}
                  className={`${styles.modeTab} ${mode === 'image' ? styles.modeActive : ''}`}
                  onClick={() => setMode('image')}
                >
                  <ImageIcon size={14} />
                  <span>Optimize Image</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'zip'}
                  className={`${styles.modeTab} ${mode === 'zip' ? styles.modeActive : ''}`}
                  onClick={() => setMode('zip')}
                >
                  <Archive size={14} />
                  <span>ZIP Archive</span>
                </button>
              </div>
            ) : null}

            <div data-compress-block ref={modePanelRef} className={styles.modePanel}>
              {mode === 'image' && singleImage ? (
                <div className={styles.controlsBox}>
                  <div className={styles.controlGroup}>
                    <span className={styles.controlLabel}>Format</span>
                    <div className={styles.pillRow}>
                      {IMAGE_FORMATS.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          className={`${styles.pillBtn} ${format === item.id ? styles.pillActive : ''}`}
                          onClick={() => setFormat(item.id)}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className={styles.controlGroup}>
                    <span className={styles.controlLabel}>Max Width</span>
                    <div className={styles.pillRow}>
                      {WIDTH_PRESETS.map((preset) => (
                        <button
                          key={preset.value}
                          type="button"
                          className={`${styles.pillBtn} ${maxWidth === preset.value ? styles.pillActive : ''}`}
                          onClick={() => setMaxWidth(preset.value)}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className={styles.sliderRow}>
                    <div className={styles.sliderHead}>
                      <span className={styles.controlLabel}>
                        <SlidersHorizontal size={12} />
                        <span>Quality</span>
                      </span>
                      <span className={styles.sliderVal}>
                        {format === 'image/png' ? 'Lossless' : `${quality}%`}
                      </span>
                    </div>
                    <input
                      type="range"
                      min="10"
                      max="100"
                      step="5"
                      disabled={format === 'image/png'}
                      value={quality}
                      onChange={(event) => setQuality(Number(event.target.value))}
                      className={styles.slider}
                      aria-label="Compression quality"
                    />
                  </div>
                </div>
              ) : (
                <div className={styles.zipNotice}>
                  <Archive size={16} className={styles.accentIcon} aria-hidden="true" />
                  <span>
                    Compressing {files.length === 1 ? 'file' : `${files.length} files`} into a
                    standard <strong>.zip</strong> archive locally in your browser.
                  </span>
                </div>
              )}
            </div>

            {error ? <p className={styles.errorText}>{error}</p> : null}

            <div
              data-compress-block
              className={`${styles.resultBox} ${working ? styles.resultUpdating : ''}`}
            >
              <span
                className={`${styles.workingBar} ${working ? styles.workingBarActive : ''}`}
                aria-hidden="true"
              />

              <div ref={resultStatRef} className={styles.resultInner}>
                <div className={styles.resultStats}>
                  <div className={styles.resultSizeCol}>
                    <span className={styles.resultLabel}>
                      {working && !result ? 'Compressing locally...' : 'Compressed Size'}
                    </span>
                    <p className={styles.resultSize}>
                      {result ? formatBytes(result.size) : '--'}
                      {result?.width ? (
                        <span className={styles.resultDims}>
                          {' '}
                          · {result.width}×{result.height}
                        </span>
                      ) : null}
                    </p>
                  </div>

                  {result ? (
                    <span
                      className={`${styles.savingsBadge} ${savedBytes > 0 ? styles.savingsGood : styles.savingsNeutral}`}
                    >
                      <CheckCircle2 size={12} />
                      <span>
                        {savedPercent > 0
                          ? `${savedPercent}% smaller`
                          : savedPercent === 0
                            ? 'Same size'
                            : 'Already compact'}
                      </span>
                    </span>
                  ) : null}
                </div>

                <div className={styles.ratioTrack} aria-hidden="true">
                  <div className={styles.ratioFill} style={{ width: `${ratioWidth}%` }} />
                </div>

                <div className={styles.actions}>
                  <button
                    type="button"
                    disabled={!result || working}
                    className={styles.downloadBtn}
                    onClick={handleDownload}
                  >
                    <Download size={15} />
                    <span>Download {mode === 'zip' ? '.ZIP' : 'Image'}</span>
                  </button>
                  <button
                    type="button"
                    className={styles.uploadMoreBtn}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    New File
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>,
    document.body
  )
}
