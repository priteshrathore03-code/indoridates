export interface SwipeUser {
  id: string;
  name: string;
  age: number;
  bio: string;
  media: string[];
  distance?: number;
  latitude?: number;
  longitude?: number;
  gender?: string;
}

export type SwipeAction = "like" | "dislike" | "superlike";