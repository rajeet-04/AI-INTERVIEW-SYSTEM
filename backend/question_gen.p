import openai

def generate_questions(role):

    prompt=f"""
Generate 5 interview questions for {role}
"""

    res=openai.ChatCompletion.create(
    model="gpt-4o-mini",
    messages=[{"role":"user","content":prompt}]
    )

    return res.choices[0].message.content