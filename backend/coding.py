from openai import OpenAI
import os
from dotenv import load_dotenv

load_dotenv()

client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))


def evaluate_code(code):

    prompt = f"""
You are a senior software engineer interviewer.

Evaluate the candidate code.

Code:
{code}

Provide:

1. Correctness
2. Time Complexity
3. Space Complexity
4. Improvements
"""

    response = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[
            {"role": "user", "content": prompt}
        ]
    )

    return response.choices[0].message.content