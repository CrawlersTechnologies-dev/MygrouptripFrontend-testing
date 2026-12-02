/**
 * Tiny motion helpers shared across landing-page sections.
 * Keeps animations consistent and performant.
 */
export const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } },
};

export const fadeIn = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.7 } },
};

export const stagger = (gap = 0.08) => ({
  hidden: {},
  visible: { transition: { staggerChildren: gap } },
});

export const float = {
  animate: {
    y: [0, -6, 0],
    transition: { duration: 4, repeat: Infinity, ease: "easeInOut" },
  },
};
