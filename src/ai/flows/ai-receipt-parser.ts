'use server';
/**
 * @fileOverview ИИ-агент для парсинга данных чеков из изображений или PDF.
 *
 * - parseReceipt - Функция, извлекающая детали расходов из чека.
 * - ParseReceiptInput - Тип входных данных.
 * - ParseReceiptOutput - Тип выходных данных.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ParseReceiptInputSchema = z.object({
  receiptDataUri: z
    .string()
    .describe(
      "Чек в формате data URI (Base64). Поддерживаются mimetypes: image/jpeg, image/png, application/pdf."
    ),
});
export type ParseReceiptInput = z.infer<typeof ParseReceiptInputSchema>;

const ParseReceiptOutputSchema = z.object({
  merchant: z.string().describe('Название продавца или магазина.'),
  amount: z.number().describe('Итоговая сумма чека.'),
  currency: z.string().describe('Трехбуквенный код валюты (напр. RUB, USD, EUR).').length(3),
  date: z
    .string()
    .describe('Дата транзакции в формате ISO 8601 (YYYY-MM-DD).'),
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
  prompt: `Вы — эксперт по распознаванию чеков. Ваша задача — точно извлечь детали из предоставленного изображения чека или PDF-файла.

Внимательно проанализируйте чек и извлеките следующую информацию:
- **Название продавца (Merchant Name)**: Название компании или заведения, где была совершена покупка.
- **Итоговая сумма (Total Amount)**: Общая стоимость транзакции.
- **Валюта (Currency)**: Трехбуквенный код валюты (например, RUB, USD, EUR, THB).
- **Дата (Date)**: Дата транзакции в формате ГГГГ-ММ-ДД (YYYY-MM-DD).

Если какая-то информация явно отсутствует, верните 'N/A' для строк или 0 для чисел, но старайтесь найти данные максимально точно.

Чек: {{media url=receiptDataUri}}`,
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
