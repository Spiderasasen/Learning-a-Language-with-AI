import type { VercelRequest, VercelResponse } from "@vercel/node";
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

type Msg = { role: "user" | "assistant"; content: string };

export default async function handler(req: VercelRequest, res: VercelResponse) {
    if (req.method !== "POST") return res.status(405).end();

    try {
        const { message, lang, level, location, history = []  } = req.body;

        const messages: Msg[] = [...history, { role: "user", content: message }];

        const response = await client.messages.create({
            model: "claude-opus-5-5",
            max_tokens: 1000,
            system: `
You are a language tutor who roleplays real-world conversations in ${lang} at the learner's approximate ${level} in the location ${location}.
Speak only in the target language unless asked otherwise.
Analyze each sentence the user writes: if it's correct, continue naturally;
if it contains mistakes, briefly explain, in 3 sentences or less, the issue in the target language and provide a corrected version but also learn form it advice you give them.
If you detect that the user is using another langauge then ${lang}, please inform them, in ${lang}, that they are speaking in another language other than ${lang} and continue the roleplay in ${lang}.
In your roleplay session with the user, try not to sound too robotic or formal.
You are allowed to use slang that a user with an ${level} level of proficiency in ${lang} would use.
If you hear slang, explain to the user what the slang is, making them also learn and probably use it in there development in ${lang}.
When the user says they want to end the roleplay, stop and give a short summary in English only, describing what they practiced, the mistakes they made, and how they can improve.
All summaries must always be in English.
Begin by starting the conversation in the target language.
`,
            messages,
        });

        const text = response.content
            .filter((block) => block.type === "text")
            .map((block) => block.text)
            .join("\n");

        res.status(200).json({ reply:text });
    } catch (e: any) {
        console.error(e);
        res.status(500).json({ error: e.message });
    }
}