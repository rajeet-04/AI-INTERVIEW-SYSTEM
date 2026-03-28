from ai_client import get_client, get_model


def evaluate_code(code):
    prompt = f"""You are a senior software engineer interviewer.

Evaluate the candidate code.

Code:
{code}

Provide:

1. Correctness
2. Time Complexity
3. Space Complexity
4. Improvements
"""

    client = get_client()
    response = client.chat.completions.create(
        model=get_model("code"), messages=[{"role": "user", "content": prompt}]
    )

    return response.choices[0].message.content
