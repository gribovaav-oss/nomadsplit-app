'use server';
/**
 * @fileOverview An AI agent for parsing receipt details from images or PDFs.
 *
 * - parseReceipt - A function that extracts expense details from a receipt.
 * - ParseReceiptInput - The input type for the parseReceipt function.
 * - ParseReceiptOutput - The return type for the parseReceipt function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ParseReceiptInputSchema = z.object({
  receiptDataUri: z
    .string()
    .describe(
      "A receipt, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'. Supported mimetypes include image/jpeg, image/png, application/pdf."
    ),
});
export type ParseReceiptInput = z.infer<typeof ParseReceiptInputSchema>;

const ParseReceiptOutputSchema = z.object({
  merchant: z.string().describe('The name of the merchant.'),
  amount: z.number().describe('The total amount of the expense.'),
  currency: z.string().describe('The currency of the expense, e.g., USD, EUR, RUB.').length(3),
  date: z
    .string()
    .describe('The date of the transaction in ISO 8601 format (YYYY-MM-DD).'),
});
export type ParseReceiptOutput = z.infer<typeof ParseReceiptOutputSchema>;

export async function parseReceipt(
  input: ParseReceiptInput
): Promise<ParseReceiptOutput> {
  return aiReceiptParserFlow(input);
}

const prompt = ai.definePrompt({
  name: 'aiReceiptParserPrompt',
  input: {schema: ParseReceiptInputSchema},
  output: {schema: ParseReceiptOutputSchema},
  prompt: `You are an expert receipt parser. Your task is to accurately extract specific details from a provided receipt image or PDF.

Carefully analyze the receipt and extract the following information:
- **Merchant Name**: The name of the business where the transaction occurred.
- **Total Amount**: The total monetary value of the transaction.
- **Currency**: The three-letter currency code (e.g., USD, EUR, RUB) used for the transaction.
- **Date**: The date of the transaction in YYYY-MM-DD format.

If any information is not explicitly available on the receipt, return 'N/A' for strings or 0 for numbers, but prioritize finding the information.

Receipt: {{media url=receiptDataUri}}`,
});

const aiReceiptParserFlow = ai.defineFlow(
  {
    name: 'aiReceiptParserFlow',
    inputSchema: ParseReceiptInputSchema,
    outputSchema: ParseReceiptOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
