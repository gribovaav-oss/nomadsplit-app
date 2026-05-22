
'use server';
/**
 * @fileOverview AI Flow для распознавания данных с чеков.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ReceiptParserInputSchema = z.object({
  photoDataUri: z.string().describe("Фото чека в формате base64"),
});

const ReceiptParserOutputSchema = z.object({
  description: z.string().describe('Название покупки'),
  amount: z.number().describe('Сумма'),
  currency: z.string().describe('Валюта (RUB, USD, EUR, THB)'),
  date: z.string().describe('Дата в формате YYYY-MM-DD'),
});

export async function parseReceipt(input: {photoDataUri: string}) {
  return parseReceiptFlow(input);
}

const parseReceiptFlow = ai.defineFlow(
  {
    name: 'parseReceiptFlow',
    inputSchema: ReceiptParserInputSchema,
    outputSchema: ReceiptParserOutputSchema,
  },
  async input => {
    const {output} = await ai.generate({
      prompt: `Ты — эксперт по анализу чеков. Распознай данные с предоставленного изображения. 
      Если на чеке несколько покупок, выдели общую сумму. 
      Верни описание (что куплено), сумму (число), валюту и дату.
      Фото: {{media url=photoDataUri}}`,
      input: { photoDataUri: input.photoDataUri },
      output: { schema: ReceiptParserOutputSchema }
    });
    return output!;
  }
);
