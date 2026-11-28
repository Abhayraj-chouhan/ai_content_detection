import { motion } from 'framer-motion'

export default function GlassCard({ children, className = '', glow = '', animate = true, ...props }) {
  const Wrapper = animate ? motion.div : 'div'
  const motionProps = animate
    ? { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.4, ease: 'easeOut' } }
    : {}

  return (
    <Wrapper
      className={`glass rounded-2xl p-5 ${glow} ${className}`}
      {...motionProps}
      {...props}
    >
      {children}
    </Wrapper>
  )
}

