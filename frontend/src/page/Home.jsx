import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Mic, FileText, Code, BarChart3, ArrowRight, Sparkles } from "lucide-react";

const features = [
  {
    icon: Mic,
    title: "Mock Interview",
    description: "Practice with AI-powered voice and text interviews",
    path: "/mock",
    color: "from-blue-500 to-cyan-500",
  },
  {
    icon: FileText,
    title: "Resume Analysis",
    description: "Get ATS optimization tips and keyword suggestions",
    path: "/resume",
    color: "from-green-500 to-emerald-500",
  },
  {
    icon: Code,
    title: "Coding Practice",
    description: "Solve technical challenges and get instant feedback",
    path: "/coding",
    color: "from-purple-500 to-pink-500",
  },
  {
    icon: BarChart3,
    title: "Performance Dashboard",
    description: "Track your progress and improvement areas",
    path: "/dashboard",
    color: "from-orange-500 to-yellow-500",
  },
];

export default function Home() {
  const navigate = useNavigate();
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-[var(--color-background)]">
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-[var(--color-primary)]/20 to-transparent pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-20">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[var(--color-primary)]/10 border border-[var(--color-primary)]/20 text-[var(--color-primary)] text-sm mb-6">
              <Sparkles className="w-4 h-4" />
              AI-Powered Interview Prep
            </div>

            <h1 className="heading-1 mb-4">
              Ace Your Next <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-accent)]">Interview</span>
            </h1>

            <p className="text-lg text-[var(--color-text-muted)] max-w-2xl mx-auto mb-8">
              Practice with AI interviewers, get instant feedback, and track your improvement. 
              From technical questions to behavioral scenarios.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={() => navigate("/mock")}
                className="btn-primary px-8 py-3 text-lg flex items-center justify-center gap-2"
              >
                Start Practice
                <ArrowRight className="w-5 h-5" />
              </button>
              <button
                onClick={() => navigate("/dashboard")}
                className="btn-secondary px-8 py-3 text-lg"
              >
                View Dashboard
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map(({ icon: Icon, title, description, path, color }) => (
              <button
                key={path}
                onClick={() => navigate(path)}
                className="card-hover text-left group p-6"
              >
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
                <h3 className="font-semibold text-lg mb-2">{title}</h3>
                <p className="text-sm text-[var(--color-text-muted)]">{description}</p>
                <div className="mt-4 flex items-center text-[var(--color-primary)] text-sm font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                  Start now <ArrowRight className="w-4 h-4 ml-1" />
                </div>
              </button>
            ))}
          </div>

          <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="text-4xl font-bold text-[var(--color-primary)] mb-2">10K+</div>
              <div className="text-[var(--color-text-muted)]">Interviews Practiced</div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-[var(--color-accent)] mb-2">92%</div>
              <div className="text-[var(--color-text-muted)]">Improvement Rate</div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-[var(--color-warning)] mb-2">4.9★</div>
              <div className="text-[var(--color-text-muted)]">User Rating</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
