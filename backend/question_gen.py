from openai import OpenAI
import os
import json
from dotenv import load_dotenv

load_dotenv()

client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))


def generate_interview_questions(role: str, num_questions: int = 5) -> list:
    """
    Generate structured interview questions for a role.

    Returns list of question strings.
    """
    prompt = f"""Generate {num_questions} technical interview questions for a {role} role.
    
Requirements:
- Mix of question types: behavioral, technical, situational
- Questions should be relevant to real-world {role} interviews
- Each question should take 2-5 minutes to answer

Output as a JSON array of question strings only:
["Question 1?", "Question 2?", ...]

Do not include numbering, categories, or any text outside the JSON array.
"""

    response = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[
            {"role": "system", "content": "You are an expert technical interviewer."},
            {"role": "user", "content": prompt},
        ],
        temperature=0.7,
    )

    raw_content = response.choices[0].message.content.strip()

    # Parse JSON array
    try:
        if raw_content.startswith("```"):
            raw_content = raw_content.split("```")[1]
            if raw_content.startswith("json"):
                raw_content = raw_content[4:]
            raw_content = raw_content.strip()

        questions = json.loads(raw_content)

        # Ensure we have the right number
        if len(questions) < num_questions:
            # Generate more by repeating pattern
            while len(questions) < num_questions:
                questions.append(questions[len(questions) % len(questions)])

        return questions[:num_questions]

    except json.JSONDecodeError as e:
        # Fallback: parse as plain text
        lines = raw_content.split("\n")
        questions = []
        for line in lines:
            line = line.strip()
            # Remove numbering like "1.", "2.", "-", etc.
            for prefix in ["1.", "2.", "3.", "4.", "5.", "- ", "* ", "• "]:
                if line.startswith(prefix):
                    line = line[len(prefix) :].strip()
            if line and "?" in line:
                questions.append(line)

        return (
            questions[:num_questions]
            if questions
            else [
                f"Tell me about your experience with {role}.",
                f"What are the key skills needed for a {role}?",
                f"Describe a challenging project you've worked on.",
                f"How do you stay updated with {role} technologies?",
                f"What would you do in the first 30 days as a {role}?",
            ]
        )


def generate_questions(role: str) -> str:
    """
    Legacy function for backward compatibility.
    Returns questions as a formatted string.
    """
    questions = generate_interview_questions(role, 5)
    return "\n".join([f"{i + 1}. {q}" for i, q in enumerate(questions)])
