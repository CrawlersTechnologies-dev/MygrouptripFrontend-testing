import React from "react";
import {
  Sparkles,
  Bike,
  Mountain,
  Tent,
  Users,
  GraduationCap,
  Camera,
  Utensils,
  Trophy,
  Music,
  Briefcase,
  Compass,
  Tag,
} from "lucide-react";

export const PREDEFINED_CATEGORIES = [
  { id: "all", label: "All Events", icon: Sparkles, color: "text-amber-500 bg-amber-500/10 border-amber-500/20" },
  { id: "Bike Ride", label: "Bike Rides", icon: Bike, color: "text-blue-500 bg-blue-500/10 border-blue-500/20" },
  { id: "Trek", label: "Treks & Hikes", icon: Mountain, color: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20" },
  { id: "Camping", label: "Camping", icon: Tent, color: "text-green-500 bg-green-500/10 border-green-500/20" },
  { id: "Meetup", label: "Social Meetups", icon: Users, color: "text-indigo-500 bg-indigo-500/10 border-indigo-500/20" },
  { id: "Workshop", label: "Workshops", icon: GraduationCap, color: "text-purple-500 bg-purple-500/10 border-purple-500/20" },
  { id: "Photography", label: "Photography", icon: Camera, color: "text-pink-500 bg-pink-500/10 border-pink-500/20" },
  { id: "Food", label: "Food & Drinks", icon: Utensils, color: "text-orange-500 bg-orange-500/10 border-orange-500/20" },
  { id: "Sports", label: "Sports & Fitness", icon: Trophy, color: "text-red-500 bg-red-500/10 border-red-500/20" },
  { id: "Music", label: "Music & Concerts", icon: Music, color: "text-violet-500 bg-violet-500/10 border-violet-500/20" },
  { id: "Corporate", label: "Corporate", icon: Briefcase, color: "text-sky-500 bg-sky-500/10 border-sky-500/20" },
];

export function getCategoryConfig(categoryName) {
  const found = PREDEFINED_CATEGORIES.find(
    (c) => c.id.toLowerCase() === (categoryName || "").toLowerCase() || c.label.toLowerCase() === (categoryName || "").toLowerCase()
  );
  if (found) return found;

  // Custom Category fallback
  return {
    id: categoryName || "Custom",
    label: categoryName || "Custom Event",
    icon: Tag,
    color: "text-primary bg-primary/10 border-primary/20",
  };
}
