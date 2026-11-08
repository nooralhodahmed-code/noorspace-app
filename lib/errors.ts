export function friendlyDbError(message: string | undefined): string {
  if (!message) return "Something went wrong. Please try again.";

  if (/row-level security|permission denied for table|violates row-level security/i.test(message)) {
    return "You need to reach level 2 to post in this community. Earn points by engaging first.";
  }

  if (/duplicate key value/i.test(message)) {
    return "That already exists.";
  }

  if (/foreign key/i.test(message)) {
    return "That item no longer exists. Refresh the page and try again.";
  }

  return message;
}
