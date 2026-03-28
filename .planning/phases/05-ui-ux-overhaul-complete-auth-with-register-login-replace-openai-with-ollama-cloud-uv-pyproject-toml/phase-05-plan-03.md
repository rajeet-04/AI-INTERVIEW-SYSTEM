---
phase: 5
plan: 3
name: "modern-ui-tailwind"
type: "feature"
autonomous: false
wave: 3
depends_on: ["phase-05-plan-02"]

# Context
@project_context: PROJECT.md

# Requirements
requirements: []

# Objectives
objective: |
  Overhaul the frontend UI with Tailwind CSS for modern, responsive design.
  Create a consistent design system with proper components and layouts.

# Success Criteria
success_criteria:
  - Tailwind CSS integrated with proper config
  - Modern, clean design for all pages
  - Fully responsive on mobile/tablet/desktop
  - Consistent components (buttons, inputs, cards)
  - Smooth animations and transitions

---

## Context

### What We're Building
UI/UX overhaul with Tailwind CSS:
1. **Tailwind Setup**: Configure for React/Vite
2. **Design System**: Colors, typography, spacing tokens
3. **Components**: Buttons, inputs, cards, modals
4. **Pages**: Modern versions of all pages
5. **Responsive**: Mobile-first design

### Why Tailwind CSS?
- **Utility-first**: Fast development
- **Consistent**: Design tokens built-in
- **Responsive**: Easy breakpoints
- **Modern**: Industry standard
- **Small bundle**: Tree-shaking removes unused

### Architecture
```
frontend/
├── src/
│   ├── components/     # Reusable UI components
│   ├── page/          # Page layouts
│   ├── index.css      # Tailwind imports
│   └── App.jsx        # Root with routing
├── tailwind.config.js  # Theme configuration
└── package.json       # Dependencies
```

---

## Tasks

### Task 1: Install and Configure Tailwind
**Type:** auto
**Files:** `frontend/`

**Implementation:**
1. Install tailwindcss, postcss, autoprefixer
2. Create tailwind.config.js with custom theme
3. Create postcss.config.js
4. Update index.css with Tailwind directives

### Task 2: Design System
**Type:** auto
**Files:** `frontend/tailwind.config.js`

**Implementation:**
1. Define color palette
2. Set up typography scale
3. Configure spacing system
4. Add custom animations

### Task 3: Base Components
**Type:** auto
**Files:** `frontend/src/components/ui/`

**Implementation:**
1. Button component (variants: primary, secondary, ghost)
2. Input component (with label, error states)
3. Card component (with header, body, footer)
4. Modal component (with backdrop, animation)
5. Badge component (for status, tags)

### Task 4: Layout Components
**Type:** auto
**Files:** `frontend/src/components/layout/`

**Implementation:**
1. Navbar with navigation
2. Sidebar (desktop) / Drawer (mobile)
3. Page container with padding
4. Footer (optional)

### Task 5: Dashboard Page
**Type:** auto
**Files:** `frontend/src/page/Dashboard.jsx`

**Implementation:**
1. Stats cards with icons
2. Score chart (recharts or chart.js)
3. Interview history list
4. Improvement suggestions

### Task 6: MockInterview Page
**Type:** auto
**Files:** `frontend/src/page/MockInterview.jsx`

**Implementation:**
1. Modern chat interface
2. Voice controls with waveform
3. Transcript display
4. Score visualization
5. Mode toggle (text/voice)

### Task 7: Login/Register Page
**Type:** auto
**Files:** `frontend/src/page/Login.jsx`

**Implementation:**
1. Centered card layout
2. Tab switcher (login/register)
3. Form with validation
4. Social login buttons (optional)
5. Password strength indicator

### Task 8: Responsive Testing
**Type:** checkpoint:human-verify
**Verification:**
1. Test on mobile (375px)
2. Test on tablet (768px)
3. Test on desktop (1280px)
4. Verify all interactions work
5. Check accessibility

---

## Technical Notes

### Tailwind Configuration

```js
// tailwind.config.js
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        primary: "#2563eb",
        secondary: "#64748b",
        accent: "#10b981",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
```

### Component Structure

```jsx
// components/ui/Button.jsx
export function Button({ variant = "primary", children, ...props }) {
  return (
    <button
      className={cn(
        "px-4 py-2 rounded-lg font-medium transition-colors",
        "focus:outline-none focus:ring-2 focus:ring-offset-2",
        {
          "bg-primary text-white hover:bg-primary-dark": variant === "primary",
          "bg-gray-200 text-gray-800 hover:bg-gray-300": variant === "secondary",
        }
      )}
      {...props}
    >
      {children}
    </button>
  );
}
```

### CSS Variables (for theming)

```css
:root {
  --color-primary: #2563eb;
  --color-secondary: #64748b;
  --color-accent: #10b981;
  --color-danger: #ef4444;
  --radius: 0.5rem;
}
```

---

## Files to Create/Modify

| File | Action | Purpose |
|------|--------|---------|
| `frontend/package.json` | Modify | Add Tailwind deps |
| `frontend/tailwind.config.js` | Create | Theme configuration |
| `frontend/postcss.config.js` | Create | PostCSS config |
| `frontend/src/index.css` | Modify | Tailwind directives |
| `frontend/src/components/ui/*.jsx` | Create | Base components |
| `frontend/src/components/layout/*.jsx` | Create | Layout components |
| `frontend/src/page/*.jsx` | Modify | Modern page designs |

---

## Key Decisions Made

1. **Tailwind over CSS Modules**: Faster, more consistent
2. **Headless UI for accessibility**: Best practice
3. **clsx + tailwind-merge**: Clean className handling
4. **CSS variables**: Easy theming support
5. **Mobile-first**: Progressive enhancement approach
