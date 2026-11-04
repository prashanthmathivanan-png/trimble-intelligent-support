# Trimble Intelligent Support Frontend

A modern React application built with Vite for Trimble's Intelligent Support ecosystem. The current state of this application provides a user-friendly interface for warranty claim management and user authentication using TID.

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Services](#services)
- [Project Structure](#project-structure)
- [Warranty Claim Workflow](#warranty-claim-workflow)
- [State Management with XState](#state-management-with-xstate)
- [Getting Started](#getting-started)
- [Available Scripts](#available-scripts)
- [Modus Web Components](#modus-web-components)
- [Testing](#testing)
- [Deployment](#deployment)
- [Contributing](#contributing)

## Overview

Trimble Intelligent Support Frontend is a robust and modular React application designed for users to effortlessly create tickets for different services like warranty claim, repair, support and more. The application follows a well-organized structure with clear separation of concerns, focusing on maintainability, scalability, and testability. The current release emphasizes improvements to the Product Information component of the warranty claim workflow, enhancing the user experience with intelligent serial number lookup, autocomplete part selection, and streamlined product details display.

## Features

- **Authentication System**: Secure login, authentication flow with route protection
- **Warranty Claim Management**: Multi-step form with validation
  - **Product Information**: Intelligent serial number lookup with autocomplete part selection
  - **Problem Description**: Detailed issue documentation with guided form fields
  - **Expense Submission**: Structured expense input with supporting documentation
- **Interactive Form Components**: Real-time validation with contextual feedback
- **XState Integration**: State machines for complex UI workflows
- **Modus Design System**: Trimble's design system for consistent UI

## Tech Stack

- **React**: v19.1.0
- **Vite**: v7.0.0
- **XState**: v5.21.0 (for state management)
- **React Router**: v7.6.3
- **Modus Web Components**: v0.0.0-beta.6
- **Testing**: Vitest v3.2.4 with React Testing Library
- **ESLint**: v9.29.0 for code quality

## Services

The application includes several key services for the warranty claim workflow:

- **Product Service**: Handles product information retrieval by serial number
- **Serial to Part Service**: Maps serial numbers to compatible part numbers
- **Form Utility Services**: Dynamic field rendering and form grid management
- **Authentication Services**: TID integration and token management

## Project Structure

```
src/
├── assets/                # Images, SVGs and other static assets
├── auth/                  # Authentication related components
│   ├── Authenticated/     # Authenticated user page
│   ├── Authentication/    # Login page
│   └── LogoutPage/        # Logout functionality
├── components/            # Reusable UI components
│   └── common/            # Common components used across the application
│       ├── FormSectionAutocomplete/
│       ├── FormSectionCollapse/
│       ├── FormSectionInput/
│       ├── Navbar/
│       └── Stepper/
├── config/                # Configuration files
├── data/                  # Data models and mock data
├── guard/                 # Route protection with AuthGuard
├── hooks/                 # Custom React hooks
├── init/                  # Application initialization
│   ├── App/               # Main App component
│   └── Main/              # Entry point
├── routers/               # Routing configuration
├── services/              # API services
│   ├── AuthenticationService/
│   ├── TokenService/
│   └── WarrantyClaimServices/
├── test/                  # Test setup files
├── utils/                 # Utility functions
│   ├── AuthUtil/
│   ├── FormUtils/
│   └── LocalstorageUtil/
└── views/                 # Page components
    ├── HomePage/
    │   └── components/    # Page-specific components
    └── WarrantyClaimPage/
        ├── components/    # Warranty claim form components
        └── machines/      # XState machines for warranty claim flow
```

## Warranty Claim Workflow

The warranty claim process follows a structured multi-step approach:

1. **Product Information** (Step 1):
   - Serial number entry and validation
   - Intelligent part number selection via autocomplete
   - Display of product details (business area, sales order, etc.)
   - Contract and registration status visualization

## State Management with XState

The application uses XState for managing complex UI workflows, particularly in the warranty claim process. The state machine handles:

- Multi-step form progression
- Section validation
- Context management for form data
- State transitions between sections

Example from `warrantyClaimMachine.js`:

```javascript
export const warrantyClaimMachine = createMachine({
  id: "warrantyClaim",
  initial: "productInformation",
  context: {
    formData: {
      productInformation: {},
      problemDescription: {},
    },
    // ...other context data
  },
  states: {
    productInformation: {
      on: {
        PRODUCT_INFORMATION_VALID: {
          actions: ["markSectionValid", "activateNextSection"],
          target: "problemDescription",
        },
        // ...other transitions
      },
    },
    problemDescription: {
      // Section configuration
    },
    // ...other states
  },
});
```

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/[your-username]/smartentryportal-frontend.git
   cd smartentryportal-frontend
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Open [http://localhost:5173](http://localhost:5173) to view the app in your browser.

## Available Scripts

In the project directory, you can run:

- `npm run dev` - Starts the development server
- `npm run build` - Builds the app for production
- `npm run lint` - Lints the code using ESLint
- `npm run preview` - Previews the production build
- `npm run test` - Runs tests
- `npm run test:ui` - Runs tests with UI
- `npm run test:coverage` - Runs tests with coverage report

## Modus Web Components

This project utilizes Trimble's Modus Web Components library for consistent UI design. Components are imported from `@trimble-oss/moduswebcomponents-react` and initialized in `main.jsx`:

```javascript
import { defineCustomElements } from "@trimble-oss/moduswebcomponents/loader";
import "@trimble-oss/moduswebcomponents";

defineCustomElements();
```

Example usage in components:

```jsx
import { ModusWcTypography } from "@trimble-oss/moduswebcomponents-react";

// Later in JSX
<ModusWcTypography hierarchy="h1" size="2xl">
  Let's get started
</ModusWcTypography>;
```

## Testing

The project uses Vitest and React Testing Library for testing. Tests are colocated with their respective components:

```
ComponentName/
├── ComponentName.jsx
├── ComponentName.css
└── ComponentName.test.jsx
```

Run tests with:

```bash
npm run test
```

Generate coverage reports with:

```bash
npm run test:coverage
```

## Deployment

To build the project for production:

```bash
npm run build
```

The build artifacts will be stored in the `dist/` directory, ready for deployment to your preferred hosting platform.

CI/CD for **AWS S3 + CloudFront** (versioned releases, approval gates, rollback) is documented in [docs/deploy-aws-s3-cloudfront.md](docs/deploy-aws-s3-cloudfront.md).

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

This project is part of the Smart Entry Portal ecosystem, created by the Global Services Team.
