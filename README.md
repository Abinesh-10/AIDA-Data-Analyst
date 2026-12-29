# AIDA: Autonomous Data Analyst

A browser-based tool that turns a CSV file into a readable report, aimed at people who don't write code.

> Despite the repository name, this is a data analysis project, not a security tool.

## Features

- **Column profiling:** infers types and calculates mean, median, spread, quartiles and top values
- **Data-quality checks:** flags mostly empty columns, constant columns and outliers (IQR method)
- **Relationships:** measures how numeric columns correlate with a target you choose
- **Executive summary:** sends summary statistics to Gemini and displays a short written report
- **History:** keeps previous analyses

## Run locally

Requires Node.js and a [Gemini API key](https://aistudio.google.com/apikey).

```bash
git clone https://github.com/Abinesh-10/AIDA-Security-Analysis.git
cd AIDA-Security-Analysis
npm install
```

Create a `.env.local` file (ignored by Git):

```
GEMINI_API_KEY=your_key_here
```

```bash
npm run dev
```

The app runs at http://localhost:3000.

## Known limitations

- **Classification results are placeholders.** The accuracy and feature-importance values are randomly generated, not the output of a trained model.
- Regression mode ranks columns by correlation; it does not train a full model.
- The Gemini key is bundled into the browser code, so don't deploy this publicly without moving that call to a server.

## Built with

React 19, TypeScript, Vite and the Google Gen AI SDK
