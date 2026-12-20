import React from 'react';
import { motion } from 'framer-motion';

interface SceneTransitionProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Editorial route entrance wrapper respecting Framer Motion's reduced-motion config.
 */
export const SceneTransition: React.FC<SceneTransitionProps> = ({
  children,
  className = '',
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
};
