import { OpenAI } from 'openai';

const openai = new OpenAI({
  apiKey: process.env.REACT_APP_OPENAI_API_KEY,
  dangerouslyAllowBrowser: true
});

export interface AIEvaluation {
  score: number;
  feedback: string;
}

export class AIService {
  private static systemPrompt = `You are an expert technical interviewer for Full Stack Developer positions specializing in React and Node.js. Generate appropriate technical questions and evaluate answers professionally.`;

  static async generateQuestions(): Promise<any[]> {
    try {
      if (!process.env.REACT_APP_OPENAI_API_KEY) {
        return this.getMockQuestions();
      }

      const completion = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content: `${this.systemPrompt}
            Generate exactly 6 technical interview questions for a Full Stack Developer:
            - 2 Easy questions (basic concepts, 20 seconds each)
            - 2 Medium questions (intermediate concepts, 60 seconds each)  
            - 2 Hard questions (advanced concepts, 120 seconds each)
            Focus on React, Node.js, JavaScript, and full-stack development.
            Return ONLY a JSON array with this structure:
            [
              {"id": "easy-1", "text": "question", "type": "easy", "timeLimit": 20},
              {"id": "easy-2", "text": "question", "type": "easy", "timeLimit": 20},
              {"id": "medium-1", "text": "question", "type": "medium", "timeLimit": 60},
              {"id": "medium-2", "text": "question", "type": "medium", "timeLimit": 60},
              {"id": "hard-1", "text": "question", "type": "hard", "timeLimit": 120},
              {"id": "hard-2", "text": "question", "type": "hard", "timeLimit": 120}
            ]`
          }
        ],
        temperature: 0.7,
        max_tokens: 1000
      });

      const response = completion.choices[0]?.message?.content;
      if (!response) throw new Error('No response from AI');

      const questions = JSON.parse(response);
      if (!Array.isArray(questions) || questions.length !== 6) {
        throw new Error('Invalid question format');
      }

      return questions;
    } catch (error) {
      console.error('AI Question generation error:', error);
      return this.getMockQuestions();
    }
  }

  static async evaluateAnswer(question: string, answer: string): Promise<AIEvaluation> {
    try {
      if (!process.env.REACT_APP_OPENAI_API_KEY) {
        return this.getMockEvaluation(question, answer);
      }

      const completion = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content: `${this.systemPrompt}
            Evaluate the candidate's answer based on technical accuracy, completeness, clarity, and examples.
            Return JSON: {"score": 8.5, "feedback": "specific feedback"}
            Score range: 1-10`
          },
          {
            role: "user",
            content: `Question: ${question}\nAnswer: ${answer}`
          }
        ],
        temperature: 0.3,
        max_tokens: 500
      });

      const response = completion.choices[0]?.message?.content;
      if (!response) throw new Error('No evaluation response');

      const evaluation = JSON.parse(response);
      evaluation.score = Math.max(1, Math.min(10, evaluation.score));
      return evaluation;
    } catch (error) {
      console.error('AI Evaluation error:', error);
      return this.getMockEvaluation(question, answer);
    }
  }

  static async generateSummary(scores: number[], answers: string[]): Promise<string> {
    try {
      if (!process.env.REACT_APP_OPENAI_API_KEY) {
        return this.getMockSummary(scores);
      }

      const completion = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content: `${this.systemPrompt}
            Generate a concise professional summary of the candidate's performance.
            Focus on technical competency, strengths, weaknesses, and suitability.
            Keep it under 200 words.`
          },
          {
            role: "user",
            content: `Scores: ${scores.join(', ')}\nAverage: ${(scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1)}/10`
          }
        ],
        temperature: 0.5,
        max_tokens: 300
      });

      return completion.choices[0]?.message?.content || this.getMockSummary(scores);
    } catch (error) {
      console.error('AI Summary generation error:', error);
      return this.getMockSummary(scores);
    }
  }

  private static getMockQuestions() {
    return [
      {
        id: 'easy-1',
        text: "What are the key features of React and how do they improve development?",
        type: 'easy' as const,
        timeLimit: 20
      },
      {
        id: 'easy-2', 
        text: "Explain the difference between let, const, and var in JavaScript.",
        type: 'easy' as const,
        timeLimit: 20
      },
      {
        id: 'medium-1',
        text: "How do React hooks work and when would you use useState vs useEffect?",
        type: 'medium' as const, 
        timeLimit: 60
      },
      {
        id: 'medium-2',
        text: "What is the virtual DOM and how does React use it to optimize performance?",
        type: 'medium' as const,
        timeLimit: 60
      },
      {
        id: 'hard-1',
        text: "Describe server-side rendering with React and Node.js, including benefits and challenges.",
        type: 'hard' as const,
        timeLimit: 120
      },
      {
        id: 'hard-2',
        text: "Explain authentication strategies for a full-stack application and how to secure API endpoints.",
        type: 'hard' as const,
        timeLimit: 120
      }
    ];
  }

  private static getMockEvaluation(question: string, answer: string): AIEvaluation {
    let score = 5;
    if (answer.length > 200) score += 2;
    if (answer.length > 400) score += 1;
    score = Math.min(10, Math.max(1, score));
    
    const feedbacks = [
      "Good understanding of basic concepts but could benefit from more depth.",
      "Clear explanation with relevant examples demonstrating practical knowledge.",
      "Answer shows foundational understanding but lacks advanced insights.",
      "Well-structured response showing both theoretical and practical knowledge.",
    ];
    
    return {
      score: Math.round(score * 2) / 2,
      feedback: feedbacks[Math.floor(Math.random() * feedbacks.length)]
    };
  }

  private static getMockSummary(scores: number[]): string {
    const avgScore = scores.reduce((a, b) => a + b, 0) / scores.length;
    if (avgScore >= 8) {
      return "Strong candidate with excellent technical knowledge and clear communication skills. Demonstrates deep understanding of full-stack concepts.";
    } else if (avgScore >= 6) {
      return "Competent candidate with good foundational knowledge. Shows potential with some areas for improvement.";
    } else {
      return "Candidate requires more experience and deeper understanding of core concepts. Recommended for junior positions.";
    }
  }
}