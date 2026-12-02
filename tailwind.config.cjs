/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./public/index.html"
  ],
  theme: {
    extend: {
      fontFamily: {
        primary: ['var(--font-primary)'],
        secondary: ['var(--font-secondary)'],
        stylized: ['var(--font-stylized)'],
        // Compatibility aliases for existing components.
        brand: ['var(--font-primary)'],
        display: ['var(--font-primary)'],
        sans: ['var(--font-primary)']
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
        'mgt-none': 'var(--mgt-radius-none)',
        'mgt-xs': 'var(--mgt-radius-xs)',
        'mgt-sm': 'var(--mgt-radius-sm)',
        'mgt-md': 'var(--mgt-radius-md)',
        'mgt-lg': 'var(--mgt-radius-lg)',
        'mgt-xl': 'var(--mgt-radius-xl)',
        'mgt-2xl': 'var(--mgt-radius-2xl)',
        'mgt-full': 'var(--mgt-radius-full)',
        'mgt-card': 'var(--mgt-radius-card)',
        'mgt-panel': 'var(--mgt-radius-panel)',
        'mgt-dialog': 'var(--mgt-radius-dialog)',
        'mgt-control': 'var(--mgt-radius-control)',
        'mgt-pill': 'var(--mgt-radius-pill)'
      },
      spacing: {
        'mgt-01': 'var(--mgt-space-01)',
        'mgt-02': 'var(--mgt-space-02)',
        'mgt-03': 'var(--mgt-space-03)',
        'mgt-04': 'var(--mgt-space-04)',
        'mgt-05': 'var(--mgt-space-05)',
        'mgt-06': 'var(--mgt-space-06)',
        'mgt-07': 'var(--mgt-space-07)',
        'mgt-08': 'var(--mgt-space-08)',
        'mgt-09': 'var(--mgt-space-09)',
        'mgt-10': 'var(--mgt-space-10)',
        'mgt-11': 'var(--mgt-space-11)',
        'mgt-12': 'var(--mgt-space-12)',
        'mgt-13': 'var(--mgt-space-13)',
        'mgt-page-inset': 'var(--mgt-layout-page-inset)',
        'mgt-section-gap': 'var(--mgt-layout-section-gap)',
        'mgt-card-padding': 'var(--mgt-layout-card-padding)',
        'mgt-grid-gap': 'var(--mgt-layout-grid-gap)',
        'mgt-stack-gap': 'var(--mgt-layout-stack-gap)'
      },
      colors: {
        brand: {
          coral: '#ff613a',
          peach: '#fda688',
          canvas: '#f5ede1',
          charcoal: '#2d2d2d',
          text: 'var(--color-text-brand)',
        },
        'tab-active': 'var(--tab-active)',
        'tab-active-bg': 'var(--tab-active-bg)',
        'tab-active-border': 'var(--tab-active-border)',
        tertiary: 'var(--color-text-tertiary)',
        'warning-text': 'var(--color-status-warning)',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))'
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))'
        },
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))'
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))'
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))'
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))'
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))'
        },
        warning: {
          DEFAULT: 'hsl(var(--warning))',
          foreground: 'hsl(var(--warning-foreground))'
        },
        success: {
          DEFAULT: 'hsl(var(--success))',
          foreground: 'hsl(var(--success-foreground))'
        },
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))'
      },
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' }
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' }
        }
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out'
      }
    }
  },
  plugins: [
    require("tailwindcss-animate"),
    require("tailwind-scrollbar")
  ]
};
