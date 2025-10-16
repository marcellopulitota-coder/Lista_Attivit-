export interface Todo {
  id: number;
  text: string;
  completed: boolean;
  notes?: string;
  date?: string;
}