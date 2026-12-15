import useInView from '../../utils/useInView'
import styles from './ProjectCard.module.css'

export default function ProjectCard({ project, index = 0 }) {
  const ref = useInView({ staggerSelector: '[data-reveal]', staggerDelay: 75 })
  const number = String(index + 1).padStart(2, '0')

  return (
    <article ref={ref} className={`reveal ${styles.item}`}>
      <div className={styles.main}>
        <div data-reveal className={styles.meta}>
          <span className={styles.index}>/{number}</span>
          <span className={styles.category}>{project.category}</span>
        </div>

        <h3 data-reveal className={styles.title}>{project.title}</h3>
        <p data-reveal className={styles.description}>{project.description}</p>

        <ul data-reveal className={styles.metrics}>
          {project.metrics.map((metric, metricIndex) => (
            <li key={`${metric.label}-${metric.value}-${metricIndex}`}>
              <strong>{metric.value}</strong>
              <span>{metric.label}</span>
            </li>
          ))}
        </ul>

        <a
          data-reveal
          className={styles.link}
          href={project.github}
          target="_blank"
          rel="noreferrer"
        >
          View on GitHub
          <span aria-hidden="true">→</span>
        </a>
      </div>

      <aside className={styles.aside}>
        <div data-reveal className={styles.block}>
          <p className={styles.label}>Tech Stack</p>
          <ul className={styles.tech}>
            {project.tech.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <div data-reveal className={styles.block}>
          <p className={styles.label}>Key Achievement</p>
          <p className={styles.achievement}>{project.achievement}</p>
        </div>
      </aside>
    </article>
  )
}
