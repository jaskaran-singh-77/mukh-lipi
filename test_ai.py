import google.generativeai as genai

# PASTE YOUR API KEY INSIDE THE QUOTES BELOW
genai.configure(api_key="AIzaSyCgp8X83od_ZmN2j7KAQe6Msdhv5RfOwxU")

# Using the standard Flash model alias
model = genai.GenerativeModel('gemini-flash-latest')

# We changed the question here!
question = "How much protein does an apple have?"
print(f"Asking Gemini: {question} ...\n")

response = model.generate_content(question)

print("Gemini Answered:")
print(response.text)