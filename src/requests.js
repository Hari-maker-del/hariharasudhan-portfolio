// The CampusOS help desk sample. Which service each question reaches, and the stages a request passes, are the app's own.
export const services = ['Certificates', 'Appointments', 'Fees', 'Eligibility', 'Support'];
export const questions = [
  { text: 'I need a bonafide for my scholarship', service: 0, ticket: 'Bonafide Certificate', to: 'Academic Office', stages: ['Submitted', 'Under review', 'Approved', 'Completed'] },
  { text: 'IT department appointment venum', service: 1, ticket: 'Book Appointment', to: 'Information Technology', stages: ['Requested', 'Confirmed', 'Completed'] },
  { text: 'எனக்கு உதவி வேண்டும்', lang: 'ta', service: 4, ticket: 'Support Ticket', to: 'Student Support', stages: ['Open', 'In progress', 'Resolved'] },
];
export const idle = { q: -1, at: -1 };
/** at: 0 asked, 1 understood, 2 and up the stages of the request */
export const ask = q => ({ q, at: 0 });
export const last = s => questions[s.q].stages.length + 1;
export const done = s => s.q >= 0 && s.at >= last(s);
export const next = s => (s.q < 0 || done(s) ? s : { ...s, at: s.at + 1 });
export function words(s) {
  if (s.q < 0) return 'Pick a question to see where it goes.';
  const q = questions[s.q]; if (s.at === 0) return 'Reading the question.'; if (s.at === 1) return `Understood: ${q.ticket}, for ${q.to}.`;
  return `${q.ticket}: ${q.stages[s.at - 2].toLowerCase()}.`;
}
