def interview_prompt(answer):

    prompt = f"""
You are a professional technical interviewer.

Evaluate the candidate answer.

Candidate Answer:
{answer}

Provide:

1. Score out of 10
2. Feedback
3. Correct Answer
4. Improvement Tips
"""

    return prompt