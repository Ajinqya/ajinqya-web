// Drawn on an 18-unit grid for 18px navigation, including the collapsed rail.
const paths = {
  Stream: "M5 3.5H13A2.5 2.5 0 0 1 15.5 6V10A2.5 2.5 0 0 1 13 12.5H8L4 15.5V12.3A2.5 2.5 0 0 1 2.5 10V6A2.5 2.5 0 0 1 5 3.5ZM6 7H12M6 9.5H9.5",
  Library: "M2.5 3.5V14.5M6 3.5V14.5M9.5 4L12.5 3.25L15.5 14L12.5 14.75Z",
  Collection: "M2.5 5A1.5 1.5 0 0 1 4 3.5H6.25Q6.9 3.5 7.35 3.95L8.45 5.05Q8.9 5.5 9.55 5.5H14A1.5 1.5 0 0 1 15.5 7V13A1.5 1.5 0 0 1 14 14.5H4A1.5 1.5 0 0 1 2.5 13Z",
  Settings: "M2 5.5H5M9 5.5H16M2 12.5H9M13 12.5H16M9 5.5A2 2 0 1 1 5 5.5A2 2 0 1 1 9 5.5M13 12.5A2 2 0 1 1 9 12.5A2 2 0 1 1 13 12.5",
  Home: "M2.5 8.1Q2.5 7 3.4 6.3L7.7 2.9Q9 1.9 10.3 2.9L14.6 6.3Q15.5 7 15.5 8.1V13.3Q15.5 15.5 13.3 15.5H4.7Q2.5 15.5 2.5 13.3ZM7.3 12.5H10.7",
  Search: "M13.25 7.75A5.5 5.5 0 1 1 2.25 7.75A5.5 5.5 0 1 1 13.25 7.75ZM11.75 11.75L15.5 15.5",
  Captures: "M6 2.5H4.5Q2.5 2.5 2.5 4.5V6M12 2.5H13.5Q15.5 2.5 15.5 4.5V6M2.5 12V13.5Q2.5 15.5 4.5 15.5H6M15.5 12V13.5Q15.5 15.5 13.5 15.5H12M6.5 9H11.5M9 6.5V11.5",
  Queue: "M4 4.6Q4 2.5 6.1 2.5H11.9Q14 2.5 14 4.6V14.6Q14 16 12.8 15.2L9 12.7L5.2 15.2Q4 16 4 14.6Z",
  Notes: "M3 5Q3 2.5 5.5 2.5H12.5Q15 2.5 15 5V10.7Q15 11.6 14.3 12.3L11.8 14.8Q11.1 15.5 10.2 15.5H5.5Q3 15.5 3 13ZM10.5 15.3V12.7Q10.5 11 12.2 11H14.8M6 6H12M6 9H9",
  Drafts: "M3 14.9L3.8 11.2L12.1 2.9Q13.4 1.6 14.7 2.9L15.1 3.3Q16.4 4.6 15.1 5.9L6.8 14.2ZM10.9 4.1L13.9 7.1M10 15.4H15.5",
  Attention: "M3.5 15.8V3.5C7.4 1 10.3 5.4 14.5 2.9V10C10.3 12.5 7.4 8.1 3.5 10.6",
  Sidebar: "M2 5.5Q2 3 4.5 3H13.5Q16 3 16 5.5V12.5Q16 15 13.5 15H4.5Q2 15 2 12.5ZM6.5 3V15",
  Lab: "M2.5 12.8V4Q2.5 2.5 4 2.5H6.5Q8 2.5 8 4V12.8A2.75 2.75 0 1 1 2.5 12.8ZM8 7L10.8 4.2Q11.7 3.3 12.6 4.2L14.3 5.9Q15.2 6.8 14.3 7.7L7.4 14.6M5.25 15.55H14Q15.5 15.55 15.5 14V11.5M5.25 12.7V12.8",
  External: "M4 14L14 4M5.5 4H14V12.5",
  SignOut: "M9 2.5H5Q2.5 2.5 2.5 5V13Q2.5 15.5 5 15.5H9M7.5 9H16M12.4 5.4L16 9L12.4 12.6",
};

export const workbenchIcons = Object.keys(paths) as (keyof typeof paths)[];

export function WorkbenchIcon({ name }: { name: keyof typeof paths }) {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18"
      fill="none" stroke="currentColor" strokeWidth="1"
      strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  );
}
