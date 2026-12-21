export const GENDERS = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
  { value: "prefer_not_to_say", label: "Prefer not to say" },
] as const;
export const WORKOUT_CATEGORIES = [
  { value: "strength", label: "Strength" },
  { value: "cardio", label: "Cardio" },
  { value: "flexibility", label: "Flexibility" },
  { value: "hiit", label: "HIIT" },
  { value: "sports", label: "Sports" },
  { value: "other", label: "Other" },
] as const;
export const WORKOUT_STATUSES = ["planned", "completed"] as const;
export const MEAL_TYPES = ["breakfast", "lunch", "dinner", "snacks"] as const;
export const GOAL_CATEGORIES = ["weight", "workout", "nutrition", "performance", "other"] as const;
export const GOAL_STATUSES = ["active", "achieved", "paused"] as const;
export const REMINDER_TYPES = ["workout", "meal", "goal", "water", "custom"] as const;
export const TICKET_TYPES = ["support", "bug", "feedback"] as const;
export const TICKET_PRIORITIES = ["low", "medium", "high"] as const;
export const TICKET_STATUSES = ["open", "in_progress", "resolved", "closed"] as const;
export const NOTIFICATION_TYPES = [
  "workout_completed",
  "goal_achieved",
  "new_follower",
  "forum_response",
  "support_response",
  "reminder",
  "system",
] as const;
export const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
export const ORDERS = [
  { value: "desc", label: "Newest first" },
  { value: "asc", label: "Oldest first" },
] as const;
