import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

  // AI API Endpoints
  app.post('/api/classify-issue', async (req, res) => {
    const { prompt } = req.body;
    try {
      const aiPrompt = `
        You are an AI assistant for LifeLink+, a community impact platform.
        Given the following raw report from a volunteer, extract structured information.
        
        Report: "${prompt}"
        
        Return ONLY a JSON object with:
        {
          "title": "Short descriptive title",
          "category": "One of: Animal Rescue, Medical, Disaster, Environment, Infrastructure, Social Support, Other",
          "urgency": "One of: low, medium, high, critical",
          "summary": "Brief 1-2 sentence summary",
          "suggestedNgoType": "Type of NGO that should handle this",
          "tags": ["tag1", "tag2"]
        }
      `;
      const result = await model.generateContent(aiPrompt);
      const response = await result.response;
      const text = response.text().trim().replace(/```json/g, '').replace(/```/g, '');
      res.json(JSON.parse(text));
    } catch (error) {
      console.error('AI Classification Error:', error);
      res.status(500).json({ error: 'Failed to classify issue' });
    }
  });

  app.post('/api/generate-campaign', async (req, res) => {
    const { details } = req.body;
    try {
      const aiPrompt = `
        You are an expert NGO campaign strategist. Create a compelling campaign card for:
        ${JSON.stringify(details)}
        
        Return ONLY a JSON object with:
        {
          "title": "Catchy campaign title",
          "summary": "Compelling summary for potential volunteers",
          "cta": "Call to action text",
          "hashtags": ["#Tag1", "#Tag2"],
          "posterCopy": "Text to display on a visual poster",
          "socialCaption": "Ready-to-use social media caption"
        }
      `;
      const result = await model.generateContent(aiPrompt);
      const response = await result.response;
      const text = response.text().trim().replace(/```json/g, '').replace(/```/g, '');
      res.json(JSON.parse(text));
    } catch (error) {
      console.error('AI Campaign Error:', error);
      res.status(500).json({ error: 'Failed to generate campaign' });
    }
  });

  app.get('/api/admin-insights', async (req, res) => {
    // In a real app, you'd pass aggregate data here
    try {
      const aiPrompt = `
        Based on the current community status:
        - 15 reports for "Stray Animal Welfare" in Area A
        - 5 emergency "Medical Needs" in Area B
        - High volunteer activity on weekends
        - Average response time of NGOs: 4 hours
        
        Generate a set of 3 strategic recommendations for the platform admin. 
        Format as clear bullet points.
      `;
      const result = await model.generateContent(aiPrompt);
      res.json({ insights: result.response.text() });
    } catch (error) {
      res.status(500).json({ error: 'Failed to get insights' });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
