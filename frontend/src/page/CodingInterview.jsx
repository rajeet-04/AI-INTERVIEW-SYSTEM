import { useState } from "react";
import axios from "axios";
import CodeEditor from "../components/CodeEditor";
import { Code, Loader2, CheckCircle } from "lucide-react";

const API_URL = "http://127.0.0.1:8000";

export default function CodingInterview() {
  const [code, setCode] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!code.trim()) return;

    try {
      setLoading(true);
      const res = await axios.post(`${API_URL}/code`, { code: code });
      setResult(res.data.result);
    } catch (err) {
      setResult("Failed to evaluate code. Please try again.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--color-background)] p-4 md:p-6 lg:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="heading-2 mb-2">Coding Interview</h1>
          <p className="text-muted">Write code and get instant AI feedback on your solution</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="heading-3 flex items-center gap-2">
                <Code className="w-5 h-5 text-[var(--color-primary)]" />
                Code Editor
              </h3>
              <button
                onClick={submit}
                disabled={loading || !code.trim()}
                className="btn-primary flex items-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Evaluating...
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4" />
                    Submit Code
                  </>
                )}
              </button>
            </div>

            <div className="rounded-lg overflow-hidden border border-[var(--color-border)]">
              <CodeEditor code={code} setCode={setCode} />
            </div>
          </div>

          <div className="card">
            <h3 className="heading-3 mb-4">Evaluation Result</h3>

            {result ? (
              <div className="prose prose-invert max-w-none">
                <div className="whitespace-pre-wrap text-sm leading-relaxed">{result}</div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-64 text-[var(--color-text-muted)]">
                <Code className="w-12 h-12 mb-4 opacity-50" />
                <p>Submit your code to get feedback</p>
                <p className="text-sm mt-1">The AI will review correctness, complexity, and improvements</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
