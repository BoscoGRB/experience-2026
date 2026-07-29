// Same videos for every member regardless of language — only the
// surrounding UI (category labels, dialog copy) is translated, not these
// titles, which are exactly as titled on YouTube.
export type MeditationVideo = {
  id: string; // YouTube video ID
  title: string;
};

export type MeditationCategory = {
  key: string;
  labelKey: string; // i18n key for the category heading
  videos: MeditationVideo[];
};

export const MEDITATION_CATEGORIES: MeditationCategory[] = [
  {
    key: "yoga",
    labelKey: "meditationCategoryYoga",
    videos: [
      { id: "or6AwWhQSgU", title: "15 min After Work Yoga - All Levels" },
      { id: "BiWDsfZ3zbo", title: "Wind Down Yoga | 12-Minute Bedtime Yoga" },
      { id: "M-eqmEEcC1I", title: "Evening Yoga to Relax and Wind Down" },
    ],
  },
  {
    key: "morning-energy",
    labelKey: "meditationCategoryMorningEnergy",
    videos: [
      { id: "yYW-kjmijXw", title: "Jazz House Mix" },
      { id: "3iFjjsEgLkA", title: "Happy Music to Start Your Day" },
    ],
  },
  {
    key: "calming-music",
    labelKey: "meditationCategoryCalmingMusic",
    videos: [
      { id: "qsEBaIMCKl4", title: "20 Minute Instant CALMING MUSIC" },
      { id: "GNYwpr2ETqw", title: "Give Yourself a Moment to Unwind" },
      { id: "dby9Er6c2hc", title: "You've Done Enough Today, Get Some Rest" },
    ],
  },
  {
    key: "guided-meditation",
    labelKey: "meditationCategoryGuidedMeditation",
    videos: [
      { id: "yLCKZ5tjqIs", title: "20 Minute Guided Body Relaxation & Crystal Singing Bowls" },
      { id: "YRRjaa-Yji0", title: "10 Min Guided Meditation for Calm, Inner Peace & Stress Relief" },
      { id: "APzcnuCi58A", title: "15 Minute Letting Go and Decompressing" },
    ],
  },
];

export function thumbnailUrl(videoId: string): string {
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}
