/** أسماء مراحل المنتسب (مشتركة بين الخادم والمتصفح) */
export const STATUS_LABEL = {
  pending: "لم يدفع",
  review: "قيد المراجعة",
  approved: "جاهز للاستلام",
  card_delivered: "استلم البطاقة",
} as const;

export type Status = keyof typeof STATUS_LABEL;
