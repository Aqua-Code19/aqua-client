export const t = (text, ...values) => (typeof text === 'string' ? text : String.raw({ raw: text }, ...values));
