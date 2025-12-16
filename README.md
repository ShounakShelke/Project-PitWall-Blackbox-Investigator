# AeroInvestigator - Aviation Forensics AI

## Project Info

**URL**: [Project URL]

## Overview
AeroInvestigator is an internal tool for investigating aircraft incidents using offline RAG (Retrieval-Augmented Generation) technology. It allows investigators to chat with flight data, manuals, and historical case files in a secure, offline environment.

## Features
- **Offline RAG Engine**: Chat with aircraft manuals (FCOMs) and historical crash reports without internet access.
- **Flight Data Analysis**: Interactive timeline and anomaly detection for FDR (Flight Data Recorder) parameters.
- **Secure & Private**: All data processing happens locally in your browser/server.
- **Interactive UI**: Modern, responsive interface built with React and Tailwind CSS.

## Getting Started

### Prerequisites
- Node.js & npm installed

### Installation

1. Clone the repository:
   ```sh
   git clone <YOUR_GIT_URL>
   ```

2. Navigate to the project directory:
   ```sh
   cd aviation-forensics-ai
   ```

3. Install dependencies:
   ```sh
   npm install
   ```

4. Start the development server:
   ```sh
   npm run dev
   ```

## Technology Stack

- **Frontend**: React, Vite, Tailwind CSS, Shadcn UI
- **Logic**: JavaScript (formerly TypeScript)
- **RAG**: Custom offline vector search implementation

## Deployment

Build the project for production:
```sh
npm run build
```
And preview it:
```sh
npm run preview
```

## Contributing

1. Fork the repo
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request
