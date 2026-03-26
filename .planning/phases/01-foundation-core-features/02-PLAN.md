---
phase: 01-foundation-core-features
plan: 02
type: execute
wave: 1
depends_on: []
files_modified:
  - backend/scoring.py
autonomous: true
requirements:
  - SCOR-01
  - SCOR-02
  - SCOR-03
  - SCOR-04
must_haves:
  truths:
    - "Interview answers receive rubric-based scores with 4 dimensions"
    - "Scoring dimensions weighted: Content (30%), Communication (25%), Technical Depth (25%), Confidence (20%)"
    - "User receives actionable feedback for each scoring dimension"
    - "Scoring is traceable to specific transcript/answer segments"
  artifacts:
    - path: "backend/scoring.py"
      provides: "Rubric-based evaluation with traceable scoring"
      min_lines: 120
  key_links:
    - from: "backend/scoring.py"
      to: "backend/main.py"
      via: "/evaluate endpoint"
      pattern: "evaluate_answer"
    - from: "backend/scoring.py"
      to: "backend/schemas.py"
      via: "EvaluationCreate model"
      pattern: "from schemas import"
---

<objective>
Build rubric-based scoring engine with 4-dimension evaluation and traceable feedback.

Purpose: Core evaluation logic that powers all interview scoring. Produces weighted scores with actionable per-dimension feedback.
Output: scoring.py with structured evaluation prompt and parsing logic
</objective>

<execution_context>
@$HOME/.config/opencode/get-shit-done/workflows/execute-plan.md
@backend/prompts.py
</execution_context>

<context>
@.planning/phases/01-foundation-core-features/CONTEXT.md
@.planning/research/ARCHITECTURE.md
@.planning/research/STACK.md
</context>

<interfaces>
<!-- Scoring input/output contracts -->

Expected Input:
```python
{
    "answer_text": str,      # User's answer to evaluate
    "question_text": str,    # The question asked
    "role": str,            # Target role (e.g., "Python Backend Developer")
    "question_type": str,   # "behavioral" | "technical" | "situational"
    "segment_mapping": dict  # Optional: {"intro": "first sentence", ...}
}
```

Expected Output:
```python
{
    "content_score": float,           # 1-5
    "communication_score": float,     # 1-5
    "technical_depth_score": float,   # 1-5
    "confidence_score": float,       # 1-5
    "weighted_total": float,         # 0-100
    "strengths": List[str],          # 2-4 bullet points
    "improvements": List[str],       # 2-4 bullet points
    "segment_feedback": dict         # {"content": "Excellent opening...", ...}
}
```

Weights (per SCOR-02):
- Content Quality: 30%
- Communication: 25%
- Technical Depth: 25%
- Confidence: 20%
</interfaces>

<tasks>

<task type="auto">
  <name>Task 1: Create rubric-based scoring engine</name>
  <files>backend/scoring.py</files>
  <action>
    Create backend/scoring.py with structured evaluation:

    ```python
    from openai import OpenAI
    import os
    import json
    from typing import List, Dict, Optional
    from dotenv import load_dotenv

    load_dotenv()

    client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

    # Rubric weights per SCOR-02
    WEIGHTS = {
        "content_quality": 0.30,
        "communication": 0.25,
        "technical_depth": 0.25,
        "confidence": 0.20
    }

    # Rubric definitions for structured evaluation
    RUBRIC = """
    SCORING RUBRIC (1-5 scale per dimension):

    CONTENT QUALITY (30% weight):
    - 5: Response is highly relevant, demonstrates deep understanding, includes specific examples
    - 4: Good response with examples, minor gaps in depth or specificity
    - 3: Adequate response, lacks specific examples or shows surface-level understanding
    - 2: Vague response, unclear relevance to the question
    - 1: Off-topic or no substantive content

    COMMUNICATION (25% weight):
    - 5: Clear, concise, well-structured, natural conversational flow
    - 4: Generally clear with minor rambling or repetition
    - 3: Understandable but disorganized or overly verbose
    - 2: Difficult to follow, confusing structure
    - 1: Incomprehensible or incoherent

    TECHNICAL DEPTH (25% weight):
    - 5: Accurate, thorough, demonstrates clear expertise and problem-solving ability
    - 4: Mostly accurate with good depth, minor technical gaps
    - 3: Basic understanding only, no depth or nuance
    - 2: Significant technical gaps or misconceptions
    - 1: Factually incorrect or completely missing technical content

    CONFIDENCE (20% weight):
    - 5: Assured, decisive language, minimal filler words, strong presence
    - 4: Generally confident with minor hesitation or uncertainty markers
    - 3: Some hesitation, moderate use of filler words
    - 2: Uncertain, frequent filler words ("um", "uh", "like", "you know")
    - 1: Highly hesitant, overly apologetic, or defensive tone
    """

    def calculate_weighted_score(
        content: float,
        communication: float,
        technical: float,
        confidence: float
    ) -> float:
        """Calculate weighted total score (0-100 scale)"""
        weighted = (
            content * WEIGHTS["content_quality"] +
            communication * WEIGHTS["communication"] +
            technical * WEIGHTS["technical_depth"] +
            confidence * WEIGHTS["confidence"]
        )
        # Scale from 1-5 to 0-100
        return round(weighted * 20, 1)

    def build_evaluation_prompt(
        question: str,
        answer: str,
        role: str,
        question_type: str,
        segment_mapping: Optional[Dict] = None
    ) -> str:
        """Build structured evaluation prompt with rubric context"""
        
        segment_context = ""
        if segment_mapping:
            segments = "\n".join([f"- {k}: \"{v}\"" for k, v in segment_mapping.items()])
            segment_context = f"""
    SEGMENT MAPPING (for traceable scoring):
    {segments}
    """

        prompt = f"""You are an expert technical interview evaluator. Score the candidate's response using the structured rubric below.

    {RUBRIC}

    INTERVIEW CONTEXT:
    - Role: {role}
    - Question Type: {question_type}
    - Question: {question}
    - Candidate Answer: {answer}
    {segment_context}

    OUTPUT REQUIREMENTS:
    Return a JSON object with the following structure. Do NOT include any text outside the JSON:

    {{
        "content_quality": {{
            "score": <integer 1-5>,
            "reasoning": "<2-3 sentence explanation>",
            "segment": "<quote from answer that best demonstrates this dimension>"
        }},
        "communication": {{
            "score": <integer 1-5>,
            "reasoning": "<2-3 sentence explanation>",
            "segment": "<quote from answer>"
        }},
        "technical_depth": {{
            "score": <integer 1-5>,
            "reasoning": "<2-3 sentence explanation>",
            "segment": "<quote from answer>"
        }},
        "confidence": {{
            "score": <integer 1-5>,
            "reasoning": "<2-3 sentence explanation>",
            "segment": "<quote from answer>"
        }},
        "strengths": [
            "<specific strength with example>",
            "<specific strength with example>"
        ],
        "improvements": [
            "<specific improvement suggestion>",
            "<specific improvement suggestion>"
        ]
    }}

    IMPORTANT: 
    - Each score MUST be an integer (1, 2, 3, 4, or 5)
    - Segments should be exact quotes from the answer, max 50 characters
    - Reasoning must reference specific content from the answer
    - Return ONLY the JSON object, no markdown code blocks or additional text
    """
        return prompt

    def evaluate_answer(
        question: str,
        answer: str,
        role: str,
        question_type: str = "technical",
        segment_mapping: Optional[Dict] = None
    ) -> Dict:
        """
        Evaluate interview answer using rubric-based scoring.
        
        Returns:
            Dict with dimension scores, weighted total, strengths, improvements
        """
        prompt = build_evaluation_prompt(
            question, answer, role, question_type, segment_mapping
        )

        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": "You are a fair and detailed technical interview evaluator."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.3  # Lower temperature for consistent scoring
        )

        raw_content = response.choices[0].message.content.strip()
        
        # Parse JSON response
        try:
            # Handle potential markdown code blocks
            if raw_content.startswith("```"):
                raw_content = raw_content.split("```")[1]
                if raw_content.startswith("json"):
                    raw_content = raw_content[4:]
                raw_content = raw_content.strip()
            
            result = json.loads(raw_content)
        except json.JSONDecodeError as e:
            raise ValueError(f"Failed to parse evaluation response: {e}\nRaw: {raw_content}")

        # Calculate weighted score
        weighted_total = calculate_weighted_score(
            result["content_quality"]["score"],
            result["communication"]["score"],
            result["technical_depth"]["score"],
            result["confidence"]["score"]
        )

        # Build segment mapping for traceability (SCOR-04)
        segment_feedback = {
            "content": result["content_quality"]["segment"],
            "communication": result["communication"]["segment"],
            "technical_depth": result["technical_depth"]["segment"],
            "confidence": result["confidence"]["segment"]
        }

        return {
            "content_score": result["content_quality"]["score"],
            "communication_score": result["communication"]["score"],
            "technical_depth_score": result["technical_depth"]["score"],
            "confidence_score": result["confidence"]["score"],
            "weighted_total": weighted_total,
            "strengths": result["strengths"],
            "improvements": result["improvements"],
            "segment_mapping": segment_feedback,
            # Include reasoning for detailed feedback display
            "reasoning": {
                "content": result["content_quality"]["reasoning"],
                "communication": result["communication"]["reasoning"],
                "technical_depth": result["technical_depth"]["reasoning"],
                "confidence": result["confidence"]["reasoning"]
            }
        }

    def evaluate_multi_round(responses: List[Dict]) -> Dict:
        """
        Aggregate scores across multiple rounds for final evaluation.
        
        Args:
            responses: List of evaluation results from each round
            
        Returns:
            Aggregated scores with trends
        """
        if not responses:
            return {"error": "No responses to aggregate"}

        dimensions = ["content", "communication", "technical_depth", "confidence"]
        aggregated = {}

        for dim in dimensions:
            scores = [r[f"{dim}_score"] for r in responses if f"{dim}_score" in r]
            if scores:
                avg_score = sum(scores) / len(scores)
                first_score = scores[0]
                last_score = scores[-1]
                
                # Calculate trend
                if last_score > first_score + 0.5:
                    trend = "improving"
                elif last_score < first_score - 0.5:
                    trend = "declining"
                else:
                    trend = "stable"
                
                aggregated[dim] = {
                    "average": round(avg_score, 2),
                    "first": first_score,
                    "last": last_score,
                    "trend": trend,
                    "scores": scores
                }

        # Calculate overall weighted score
        total_weighted = sum(
            aggregated[dim]["average"] * weight 
            for dim, weight in WEIGHTS.items()
        )
        aggregated["overall"] = {
            "weighted_average": round(total_weighted * 20, 1),  # Scale to 0-100
            "rounds": len(responses)
        }

        # Aggregate strengths and improvements
        all_strengths = []
        all_improvements = []
        for r in responses:
            all_strengths.extend(r.get("strengths", []))
            all_improvements.extend(r.get("improvements", []))

        aggregated["summary"] = {
            "top_strengths": list(set(all_strengths))[:5],
            "key_improvements": list(set(all_improvements))[:5]
        }

        return aggregated
    ```
  </action>
  <verify>
    <automated>python -c "from scoring import evaluate_answer, evaluate_multi_round, WEIGHTS; print('scoring.py valid'); print('Weights:', WEIGHTS)"</automated>
  </verify>
  <done>Scoring engine evaluates with 4 dimensions, calculates weighted score, returns traceable segment mapping</done>
</task>

</tasks>

<verification>
1. evaluate_answer() returns all 4 dimension scores (1-5)
2. weighted_total calculation matches: (content*0.30 + comm*0.25 + tech*0.25 + conf*0.20) * 20
3. segment_mapping contains quotes from the answer for each dimension
4. evaluate_multi_round() aggregates across rounds with trend detection
</verification>

<success_criteria>
- backend/scoring.py exports evaluate_answer, evaluate_multi_round functions
- Each evaluation includes content_score, communication_score, technical_depth_score, confidence_score
- Weighted total is 0-100 scale
- Segment mapping ties each score to a specific quote from the answer
- Multi-round aggregation calculates trends and aggregates strengths/improvements
</success_criteria>

<output>
After completion, create `.planning/phases/01-foundation-core-features/02-PLAN-SUMMARY.md`
</output>
