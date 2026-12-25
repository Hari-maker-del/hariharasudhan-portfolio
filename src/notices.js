// The Noticeboard gallery. The categories are the app's own; the notices are adapted from its demo data,
// except the Events one, which describes what the app stores for an event.
export const kinds = ['Academic', 'Examination', 'Placement', 'Events', 'General'];
export const notices = [
  { kind: 'General', title: 'VSB IT Orientation Update', body: 'Check your class timetable and upcoming academic activities.', who: 'IT-A', pinned: true },
  { kind: 'Examination', title: 'Internal Assessment Schedule', body: 'Assessment details are published. Verify the examinations page.', who: 'IT-B' },
  { kind: 'Placement', title: 'Placement Cell Registration', body: 'Registration details are now available for eligible students.', who: 'All classes' },
  { kind: 'Academic', title: 'Normalization Case Study', body: 'Prepare a 3NF example with dependency analysis.', who: 'IT-A' },
  { kind: 'Examination', title: 'Database Management Systems', body: 'Internal exam, 10:00 to 11:30, room IT-201.', who: 'IT-A' },
  { kind: 'Events', title: 'Events and Registration', body: 'Each event has its date, location and registration link.', who: 'All classes' },
  { kind: 'Academic', title: 'OSI Model Quick Notes', body: 'Seven-layer reference notes for revision.', who: 'IT-A' },
];
export const show = kind => notices.filter(n => !kind || n.kind === kind);
export const words = kind => { const l = show(kind); return kind ? `${l.length} of ${notices.length} notices: ${l.map(n => n.title).join(' and ')}.` : `All ${notices.length} notices are on the wall.`; };
