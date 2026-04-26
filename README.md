# 🤖 Agentic AI Orchestrator

[![Next.js](https://img.shields.io/badge/Next.js-15+-black?logo=next.js)](https://nextjs.org/)
[![LangGraph](https://img.shields.io/badge/Orchestration-LangGraph-blue)](https://github.com/langchain-ai/langgraphjs)
[![Vercel AI SDK](https://img.shields.io/badge/AI-Vercel%20AI%20SDK-black)](https://sdk.vercel.ai/)
[![Prisma](https://img.shields.io/badge/Database-Prisma-2D3748?logo=prisma)](https://www.prisma.io/)

An advanced, autonomous multi-agent platform designed to research, structure, and validate comprehensive educational content. Powered by **LangGraph** and the **Vercel AI SDK**, this orchestrator transforms simple topics into full-fledged course packages through collaborative AI reasoning and human-in-the-loop verification.

---

## ✨ Key Features

### 🧠 Autonomous Multi-Agent Workflow
Features specialized AI agents that collaborate in a stateful graph to build high-quality content:
- **Researcher**: Scours the topic landscape to identify core concepts and subtopics.
- **Architect**: Structures the research into a logical lesson plan with clear objectives.
- **Quiz Builder**: Generates interactive assessments aligned with the learning objectives.
- **Validator**: Automatically scores the content for quality, coverage, and alignment.

### 🤝 Human-in-the-Loop (Approval Gate)
Experience a "Review-First" workflow. The system pauses at a dedicated **Approval Gate**, allowing you to:
- Review the drafted lesson plan and quiz.
- Provide direct feedback for the agents to iterate on.
- Approve the final version to persist it to your library.

### ⚡ Real-Time Agent Workspace
Watch the "brains" of the operation. The UI provides a live visualization of which agent is currently active, their progress, and the data they are generating.

### 🏷️ Invisible AI Summarization
Once a course is finalized, an autonomous background agent generates "Smart Summaries"—crafting catchy taglines and relevant tags to make your content library easy to navigate.

### 🔐 Secure Persistence
- **Authentication**: Powered by **NextAuth.js (v5)** for secure user accounts.
- **Database**: Courses are persisted via **Prisma** to a reliable SQLite database, ensuring your generated knowledge is never lost.

---

## 🛠️ Tech Stack

- **Framework**: [Next.js 15+](https://nextjs.org/) (App Router, React 19)
- **AI Orchestration**: [LangGraph.js](https://github.com/langchain-ai/langgraphjs)
- **LLM Integration**: [Vercel AI SDK](https://sdk.vercel.ai/)
- **Database**: [Prisma ORM](https://www.prisma.io/) with SQLite
- **Styling**: Vanilla CSS with modern tokens & [Framer Motion](https://www.framer.com/motion/)
- **Icons**: [Lucide React](https://lucide.dev/)
- **Validation**: [Zod](https://zod.dev/)

---

## 🚀 Getting Started

### 1. Prerequisites
- Node.js 20+
- OpenAI or Groq API Key

### 2. Installation
```bash
git clone https://github.com/PalrajT/AI-Agent-Orchestrater.git
cd AI-Agent-Orchestrater
npm install
```

### 3. Environment Setup
Create a `.env.local` file in the root directory:
```env
# AI Providers
OPENAI_API_KEY=your_openai_key
GROQ_API_KEY=your_groq_key

# Auth
AUTH_SECRET=your_nextauth_secret

# Database
DATABASE_URL="file:./dev.db"
```

### 4. Database Initialization
```bash
npx prisma generate
npx prisma db push
```

### 5. Run the Development Server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to start orchestrating.

---

## 🏗️ Architecture

The project follows a modular "Agent-as-a-Node" architecture within a LangGraph state machine:

```mermaid
graph TD
    Start((Start)) --> Research[Researcher Agent]
    Research --> Architect[Architect Agent]
    Architect --> Quiz[Quiz Builder Agent]
    Quiz --> Validate[Validator Agent]
    Validate --> Approval{Approval Gate}
    
    Approval -- Reject (Feedback) --> Architect
    Approval -- Approve --> Finalize[Finalizer Agent]
    Finalize --> End((End))
```

---

## 📄 License

This project is licensed under the MIT License.
