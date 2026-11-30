import { motion } from 'framer-motion'

/* ---------------- SECTION HEADING ---------------- */

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string
  title: React.ReactNode
  description: string
  action?: React.ReactNode
}) {
  return (
    <motion.div
      className="section-heading"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div>
        <div className="eyebrow">
          <i />
          {eyebrow}
        </div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>

      {action && <div className="section-heading-action">{action}</div>}
    </motion.div>
  )
}
