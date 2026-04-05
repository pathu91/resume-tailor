# ResumeTailor AI

AI-powered resume tailoring using Claude. Upload your resume, add your experience and projects, paste URL to JD or the job description itself. Your resume will be tailored to match the JD.

## Setup

1. Clone the repo and install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env.local` file in the project root:

   ```env
   ANTHROPIC_API_KEY=your_api_key_here
   ```

3. Start the dev server:

   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000) in your browser.

## How to Use

The app walks you through how to use it. Fill in all work experiences and projects. You can edit the prompt used inside of lib/resumePrompt.ts. Length of resume can be adjusted as well: 1/2 pages, or let the model decide with "Auto".

## Data & Privacy

All resume data (experiences, projects, history) is stored locally in a SQLite database on your machine. Nothing is sent to external servers except the content you submit to the Anthropic API for generation.

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
