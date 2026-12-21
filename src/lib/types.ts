export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}
export interface Paged<T> {
  data: T[];
  pagination?: Pagination;
}
export interface Doc {
  id?: string;
  _id?: string;
  createdAt?: string;
  updatedAt?: string;
}
export type Theme = "light" | "dark" | "system";
export interface NotificationPrefs {
  workoutReminders: boolean;
  mealReminders: boolean;
  goalAlerts: boolean;
  followerAlerts: boolean;
  supportAlerts: boolean;
  emailNotifications: boolean;
}
export interface Preferences {
  notifications: NotificationPrefs;
  units: { weight: "kg" | "lb"; distance: "km" | "mi"; measurement: "cm" | "in" };
  theme: Theme;
}
export interface PublicUser extends Doc {
  username: string;
  name: string;
  bio?: string;
  profilePicture?: string;
  followersCount?: number;
  followingCount?: number;
  isFollowing?: boolean;
}
export interface User extends PublicUser {
  email: string;
  age?: number;
  gender?: string;
  heightCm?: number;
  preferences?: Preferences;
}
export interface Exercise {
  name: string;
  sets?: number;
  reps?: number;
  weight?: number;
  unit?: string;
  durationMinutes?: number;
  distance?: number;
  notes?: string;
}
export interface Workout extends Doc {
  title: string;
  category?: string;
  tags?: string[];
  exercises?: Exercise[];
  notes?: string;
  durationMinutes?: number;
  caloriesBurned?: number;
  status?: "planned" | "completed";
  workoutDate?: string;
}
export interface FoodItem {
  name: string;
  quantity?: number;
  unit?: string;
  calories?: number;
  protein?: number;
  carbs?: number;
  fat?: number;
}
export interface NutritionLog extends Doc {
  date?: string;
  mealType: string;
  items?: FoodItem[];
  notes?: string;
  totalCalories?: number;
  totalProtein?: number;
  totalCarbs?: number;
  totalFat?: number;
}
export interface Measurements {
  chest?: number;
  waist?: number;
  hips?: number;
  arms?: number;
  thighs?: number;
  neck?: number;
  bodyFatPercent?: number;
  unit?: string;
}
export interface Metric {
  name: string;
  value: number;
  unit?: string;
}
export interface Progress extends Doc {
  date?: string;
  weight?: number;
  weightUnit?: string;
  bodyMeasurements?: Measurements;
  performanceMetrics?: Metric[];
  notes?: string;
}
export interface Goal extends Doc {
  title: string;
  category?: string;
  targetValue: number;
  currentValue?: number;
  unit?: string;
  deadline?: string;
  status?: string;
}
export interface AppNotification extends Doc {
  type?: string;
  title?: string;
  message?: string;
  isRead?: boolean;
}
export interface Reminder extends Doc {
  title: string;
  type?: string;
  message?: string;
  time?: string;
  daysOfWeek?: number[];
  isActive?: boolean;
}
export interface TicketResponse extends Doc {
  message: string;
  isStaff?: boolean;
  isAdmin?: boolean;
  fromSupport?: boolean;
}
export interface Ticket extends Doc {
  type?: string;
  subject: string;
  message?: string;
  priority?: string;
  status?: string;
  responses?: TicketResponse[];
}
export type Row = Record<string, string | number | undefined>;
