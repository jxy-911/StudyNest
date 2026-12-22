import type { Chapter, Priority } from '../types/models';

export interface ChapterSeedEntry {
  subjectId: string;
  chapterNumber: string;
  title: string;
  chapterType: string;
  estimatedMinutes: number;
  priority?: Priority;
  notes?: string;
  slug: string;
}

const RAW_SYLLABUS_SEEDS: ChapterSeedEntry[] = [
  // === ১. বাংলা ১ম পত্র (Bangla 1st Paper) ===
  // গদ্য (15)
  { subjectId: 'bangla-1', slug: 'prose-1', chapterNumber: '1', title: 'প্রত্যুপকার', chapterType: 'Prose (গদ্য)', estimatedMinutes: 75 },
  { subjectId: 'bangla-1', slug: 'prose-2', chapterNumber: '2', title: 'ফুলের বিবাহ', chapterType: 'Prose (গদ্য)', estimatedMinutes: 75 },
  { subjectId: 'bangla-1', slug: 'prose-3', chapterNumber: '3', title: 'সুভা', chapterType: 'Prose (গদ্য)', estimatedMinutes: 75 },
  { subjectId: 'bangla-1', slug: 'prose-4', chapterNumber: '4', title: 'একুশের গল্প', chapterType: 'Prose (গদ্য)', estimatedMinutes: 75 },
  { subjectId: 'bangla-1', slug: 'prose-5', chapterNumber: '5', title: 'বই পড়া', chapterType: 'Prose (গদ্য)', estimatedMinutes: 75 },
  { subjectId: 'bangla-1', slug: 'prose-6', chapterNumber: '6', title: 'অভাগীর স্বর্গ', chapterType: 'Prose (গদ্য)', estimatedMinutes: 75 },
  { subjectId: 'bangla-1', slug: 'prose-7', chapterNumber: '7', title: 'নিরীহ বাঙালি', chapterType: 'Prose (গদ্য)', estimatedMinutes: 75 },
  { subjectId: 'bangla-1', slug: 'prose-8', chapterNumber: '8', title: 'মমতাদি', chapterType: 'Prose (গদ্য)', estimatedMinutes: 75 },
  { subjectId: 'bangla-1', slug: 'prose-9', chapterNumber: '9', title: 'পল্লিসাহিত্য', chapterType: 'Prose (গদ্য)', estimatedMinutes: 75 },
  { subjectId: 'bangla-1', slug: 'prose-10', chapterNumber: '10', title: 'আম-আঁটির ভেঁপু', chapterType: 'Prose (গদ্য)', estimatedMinutes: 90 },
  { subjectId: 'bangla-1', slug: 'prose-11', chapterNumber: '11', title: 'উপেক্ষিত শক্তির উদ্বোধন', chapterType: 'Prose (গদ্য)', estimatedMinutes: 75 },
  { subjectId: 'bangla-1', slug: 'prose-12', chapterNumber: '12', title: 'মানুষ মুহম্মদ (স.)', chapterType: 'Prose (গদ্য)', estimatedMinutes: 75 },
  { subjectId: 'bangla-1', slug: 'prose-13', chapterNumber: '13', title: 'নিমগাছ', chapterType: 'Prose (গদ্য)', estimatedMinutes: 60 },
  { subjectId: 'bangla-1', slug: 'prose-14', chapterNumber: '14', title: 'প্রবাস বন্ধু', chapterType: 'Prose (গদ্য)', estimatedMinutes: 75 },
  { subjectId: 'bangla-1', slug: 'prose-15', chapterNumber: '15', title: 'আমাদের নতুন গৌরবগাঁথা', chapterType: 'Prose (গদ্য)', estimatedMinutes: 75 },

  // কবিতা (15 — "তোমাকে পাওয়ার জন্যে, হে স্বাধীনতা" kept intact as one poem)
  { subjectId: 'bangla-1', slug: 'poetry-1', chapterNumber: '1', title: 'বন্দনা', chapterType: 'Poetry (কবিতা)', estimatedMinutes: 60 },
  { subjectId: 'bangla-1', slug: 'poetry-2', chapterNumber: '2', title: 'প্রাণ', chapterType: 'Poetry (কবিতা)', estimatedMinutes: 60 },
  { subjectId: 'bangla-1', slug: 'poetry-3', chapterNumber: '3', title: 'কপোতাক্ষ নদ', chapterType: 'Poetry (কবিতা)', estimatedMinutes: 60 },
  { subjectId: 'bangla-1', slug: 'poetry-4', chapterNumber: '4', title: 'রানার', chapterType: 'Poetry (কবিতা)', estimatedMinutes: 60 },
  { subjectId: 'bangla-1', slug: 'poetry-5', chapterNumber: '5', title: 'অন্ধবধূ', chapterType: 'Poetry (কবিতা)', estimatedMinutes: 60 },
  {
    subjectId: 'bangla-1',
    slug: 'poetry-6',
    chapterNumber: '6',
    title: 'তোমাকে পাওয়ার জন্যে, হে স্বাধীনতা',
    chapterType: 'Poetry (কবিতা)',
    estimatedMinutes: 75,
    notes: 'Combined from the rough list items 6 and 7 into the full poem title.',
  },
  { subjectId: 'bangla-1', slug: 'poetry-7', chapterNumber: '7', title: 'ঝরনার গান', chapterType: 'Poetry (কবিতা)', estimatedMinutes: 60 },
  { subjectId: 'bangla-1', slug: 'poetry-8', chapterNumber: '8', title: 'জীবন বিনিময়', chapterType: 'Poetry (কবিতা)', estimatedMinutes: 60 },
  { subjectId: 'bangla-1', slug: 'poetry-9', chapterNumber: '9', title: 'সেইদিন এই মাঠ', chapterType: 'Poetry (কবিতা)', estimatedMinutes: 60 },
  { subjectId: 'bangla-1', slug: 'poetry-10', chapterNumber: '10', title: 'বোশেখ', chapterType: 'Poetry (কবিতা)', estimatedMinutes: 60 },
  { subjectId: 'bangla-1', slug: 'poetry-11', chapterNumber: '11', title: 'উমর ফারুক', chapterType: 'Poetry (কবিতা)', estimatedMinutes: 60 },
  { subjectId: 'bangla-1', slug: 'poetry-12', chapterNumber: '12', title: 'যাব আমি তোমার দেশে', chapterType: 'Poetry (কবিতা)', estimatedMinutes: 60 },
  { subjectId: 'bangla-1', slug: 'poetry-13', chapterNumber: '13', title: 'বৃষ্টি', chapterType: 'Poetry (কবিতা)', estimatedMinutes: 60 },
  { subjectId: 'bangla-1', slug: 'poetry-14', chapterNumber: '14', title: 'আমি কোনো আগন্তুক নই', chapterType: 'Poetry (কবিতা)', estimatedMinutes: 60 },
  { subjectId: 'bangla-1', slug: 'poetry-15', chapterNumber: '15', title: 'আমার দেশ', chapterType: 'Poetry (কবিতা)', estimatedMinutes: 60 },

  // সহপাঠ (2)
  { subjectId: 'bangla-1', slug: 'supp-1', chapterNumber: '1', title: '১৯৭১ (উপন্যাস)', chapterType: 'Supplementary (সহপাঠ)', estimatedMinutes: 150, notes: 'Novel (উপন্যাস)' },
  { subjectId: 'bangla-1', slug: 'supp-2', chapterNumber: '2', title: 'বহিপীর (নাটক)', chapterType: 'Supplementary (সহপাঠ)', estimatedMinutes: 150, notes: 'Play (নাটক)' },

  // === ২. বাংলা ২য় পত্র (Bangla 2nd Paper) ===
  // ব্যাকরণ (43)
  { subjectId: 'bangla-2', slug: 'gram-1', chapterNumber: '1', title: 'ভাষা ও বাংলা ভাষা', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 45 },
  { subjectId: 'bangla-2', slug: 'gram-2', chapterNumber: '2', title: 'বাংলা ব্যাকরণ', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 45 },
  { subjectId: 'bangla-2', slug: 'gram-3', chapterNumber: '3', title: 'বাংলা ভাষার রীতি ও বিভাজন', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 45 },
  { subjectId: 'bangla-2', slug: 'gram-4', chapterNumber: '4', title: 'বাগ্যন্ত্র', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 45 },
  { subjectId: 'bangla-2', slug: 'gram-5', chapterNumber: '5', title: 'ধ্বনি ও বর্ণ', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 45 },
  { subjectId: 'bangla-2', slug: 'gram-6', chapterNumber: '6', title: 'স্বরধ্বনি', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 45 },
  { subjectId: 'bangla-2', slug: 'gram-7', chapterNumber: '7', title: 'ব্যঞ্জনধ্বনি', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 45 },
  { subjectId: 'bangla-2', slug: 'gram-8', chapterNumber: '8', title: 'বর্ণের উচ্চারণ', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 45 },
  { subjectId: 'bangla-2', slug: 'gram-9', chapterNumber: '9', title: 'শব্দ ও পদের গঠন', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 45 },
  { subjectId: 'bangla-2', slug: 'gram-10', chapterNumber: '10', title: 'উপসর্গ দিয়ে শব্দ গঠন', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 45 },
  { subjectId: 'bangla-2', slug: 'gram-11', chapterNumber: '11', title: 'প্রত্যয় দিয়ে শব্দ গঠন', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 60 },
  { subjectId: 'bangla-2', slug: 'gram-12', chapterNumber: '12', title: 'সমাস প্রক্রিয়ায় শব্দ গঠন', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 60 },
  { subjectId: 'bangla-2', slug: 'gram-13', chapterNumber: '13', title: 'সন্ধি', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 60 },
  { subjectId: 'bangla-2', slug: 'gram-14', chapterNumber: '14', title: 'শব্দদ্বিত্ব', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 45 },
  { subjectId: 'bangla-2', slug: 'gram-15', chapterNumber: '15', title: 'নরবাচক ও নারীবাচক শব্দ', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 45 },
  { subjectId: 'bangla-2', slug: 'gram-16', chapterNumber: '16', title: 'সংখ্যাবাচক শব্দ', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 45 },
  { subjectId: 'bangla-2', slug: 'gram-17', chapterNumber: '17', title: 'শব্দের শ্রেণিবিভাগ', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 45 },
  { subjectId: 'bangla-2', slug: 'gram-18', chapterNumber: '18', title: 'বিশেষ্য', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 45 },
  { subjectId: 'bangla-2', slug: 'gram-19', chapterNumber: '19', title: 'সর্বনাম', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 45 },
  { subjectId: 'bangla-2', slug: 'gram-20', chapterNumber: '20', title: 'বিশেষণ', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 45 },
  { subjectId: 'bangla-2', slug: 'gram-21', chapterNumber: '21', title: 'ক্রিয়া', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 45 },
  { subjectId: 'bangla-2', slug: 'gram-22', chapterNumber: '22', title: 'ক্রিয়াবিশেষণ', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 45 },
  { subjectId: 'bangla-2', slug: 'gram-23', chapterNumber: '23', title: 'অনুসর্গ', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 45 },
  { subjectId: 'bangla-2', slug: 'gram-24', chapterNumber: '24', title: 'যোজক', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 45 },
  { subjectId: 'bangla-2', slug: 'gram-25', chapterNumber: '25', title: 'আবেগ', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 45 },
  { subjectId: 'bangla-2', slug: 'gram-26', chapterNumber: '26', title: 'নির্দেশক', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 45 },
  { subjectId: 'bangla-2', slug: 'gram-27', chapterNumber: '27', title: 'বচন', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 45 },
  { subjectId: 'bangla-2', slug: 'gram-28', chapterNumber: '28', title: 'বিভক্তি', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 45 },
  { subjectId: 'bangla-2', slug: 'gram-29', chapterNumber: '29', title: 'ক্রিয়াবিভক্তি', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 45 },
  { subjectId: 'bangla-2', slug: 'gram-30', chapterNumber: '30', title: 'ক্রিয়ার কাল', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 45 },
  { subjectId: 'bangla-2', slug: 'gram-31', chapterNumber: '31', title: 'বাক্যের অংশ ও শ্রেণিবিভাগ', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 45 },
  { subjectId: 'bangla-2', slug: 'gram-32', chapterNumber: '32', title: 'বাক্যের বর্গ', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 45 },
  { subjectId: 'bangla-2', slug: 'gram-33', chapterNumber: '33', title: 'উদ্দেশ্য ও বিধেয়', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 45 },
  { subjectId: 'bangla-2', slug: 'gram-34', chapterNumber: '34', title: 'সরল, জটিল ও যৌগিক বাক্য', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 60 },
  { subjectId: 'bangla-2', slug: 'gram-35', chapterNumber: '35', title: 'কারক', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 60 },
  { subjectId: 'bangla-2', slug: 'gram-36', chapterNumber: '36', title: 'বাচ্য', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 45 },
  { subjectId: 'bangla-2', slug: 'gram-37', chapterNumber: '37', title: 'উক্তি', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 45 },
  { subjectId: 'bangla-2', slug: 'gram-38', chapterNumber: '38', title: 'যতিচিহ্ন', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 45 },
  { subjectId: 'bangla-2', slug: 'gram-39', chapterNumber: '39', title: 'বাগর্থ', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 45 },
  { subjectId: 'bangla-2', slug: 'gram-40', chapterNumber: '40', title: 'বাগ্ধারা', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 45 },
  { subjectId: 'bangla-2', slug: 'gram-41', chapterNumber: '41', title: 'প্রতিশব্দ', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 45 },
  { subjectId: 'bangla-2', slug: 'gram-42', chapterNumber: '42', title: 'বিপরীত শব্দ', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 45 },
  { subjectId: 'bangla-2', slug: 'gram-43', chapterNumber: '43', title: 'শব্দজোড়', chapterType: 'Grammar (ব্যাকরণ)', estimatedMinutes: 45 },

  // নির্মিতি (6)
  { subjectId: 'bangla-2', slug: 'comp-1', chapterNumber: '1', title: 'অনুচ্ছেদ', chapterType: 'Writing (নির্মিতি)', estimatedMinutes: 60 },
  { subjectId: 'bangla-2', slug: 'comp-2', chapterNumber: '2', title: 'সারাংশ ও সারমর্ম', chapterType: 'Writing (নির্মিতি)', estimatedMinutes: 60 },
  { subjectId: 'bangla-2', slug: 'comp-3', chapterNumber: '3', title: 'ভাব-সম্প্রসারণ', chapterType: 'Writing (নির্মিতি)', estimatedMinutes: 60 },
  { subjectId: 'bangla-2', slug: 'comp-4', chapterNumber: '4', title: 'চিঠিপত্র', chapterType: 'Writing (নির্মিতি)', estimatedMinutes: 60 },
  { subjectId: 'bangla-2', slug: 'comp-5', chapterNumber: '5', title: 'সংবাদ প্রতিবেদন', chapterType: 'Writing (নির্মিতি)', estimatedMinutes: 60 },
  { subjectId: 'bangla-2', slug: 'comp-6', chapterNumber: '6', title: 'প্রবন্ধ', chapterType: 'Writing (নির্মিতি)', estimatedMinutes: 90 },

  // === ৫. পদার্থবিজ্ঞান (Physics) — 13 ===
  { subjectId: 'physics', slug: 'ch-1', chapterNumber: '1', title: 'ভৌত রাশি এবং তাদের পরিমাপ', chapterType: 'Theory', estimatedMinutes: 120 },
  { subjectId: 'physics', slug: 'ch-2', chapterNumber: '2', title: 'গতি', chapterType: 'Theory', estimatedMinutes: 120 },
  { subjectId: 'physics', slug: 'ch-3', chapterNumber: '3', title: 'বল', chapterType: 'Theory', estimatedMinutes: 120 },
  { subjectId: 'physics', slug: 'ch-4', chapterNumber: '4', title: 'কাজ, ক্ষমতা ও শক্তি', chapterType: 'Theory', estimatedMinutes: 120 },
  { subjectId: 'physics', slug: 'ch-5', chapterNumber: '5', title: 'পদার্থের অবস্থা ও চাপ', chapterType: 'Theory', estimatedMinutes: 120 },
  { subjectId: 'physics', slug: 'ch-6', chapterNumber: '6', title: 'বস্তুর ওপর তাপের প্রভাব', chapterType: 'Theory', estimatedMinutes: 120 },
  { subjectId: 'physics', slug: 'ch-7', chapterNumber: '7', title: 'তরঙ্গ ও শব্দ', chapterType: 'Theory', estimatedMinutes: 120 },
  { subjectId: 'physics', slug: 'ch-8', chapterNumber: '8', title: 'আলোর প্রতিফলন', chapterType: 'Theory', estimatedMinutes: 120 },
  { subjectId: 'physics', slug: 'ch-9', chapterNumber: '9', title: 'আলোর প্রতিসরণ', chapterType: 'Theory', estimatedMinutes: 120 },
  { subjectId: 'physics', slug: 'ch-10', chapterNumber: '10', title: 'স্থির বিদ্যুৎ', chapterType: 'Theory', estimatedMinutes: 120 },
  { subjectId: 'physics', slug: 'ch-11', chapterNumber: '11', title: 'চল বিদ্যুৎ', chapterType: 'Theory', estimatedMinutes: 120 },
  { subjectId: 'physics', slug: 'ch-12', chapterNumber: '12', title: 'বিদ্যুতের চৌম্বক ক্রিয়া', chapterType: 'Theory', estimatedMinutes: 120 },
  { subjectId: 'physics', slug: 'ch-13', chapterNumber: '13', title: 'তেজস্ক্রিয়তা ও ইলেকট্রনিকস', chapterType: 'Theory', estimatedMinutes: 120 },

  // === ৬. রসায়ন (Chemistry) — 12 ===
  { subjectId: 'chemistry', slug: 'ch-1', chapterNumber: '1', title: 'রসায়নের ধারণা', chapterType: 'Theory', estimatedMinutes: 90 },
  { subjectId: 'chemistry', slug: 'ch-2', chapterNumber: '2', title: 'পদার্থের অবস্থা', chapterType: 'Theory', estimatedMinutes: 120 },
  { subjectId: 'chemistry', slug: 'ch-3', chapterNumber: '3', title: 'পদার্থের গঠন', chapterType: 'Theory', estimatedMinutes: 120 },
  { subjectId: 'chemistry', slug: 'ch-4', chapterNumber: '4', title: 'পর্যায় সারণি', chapterType: 'Theory', estimatedMinutes: 120 },
  { subjectId: 'chemistry', slug: 'ch-5', chapterNumber: '5', title: 'রাসায়নিক বন্ধন', chapterType: 'Theory', estimatedMinutes: 120 },
  { subjectId: 'chemistry', slug: 'ch-6', chapterNumber: '6', title: 'মোলের ধারণা ও রাসায়নিক গণনা', chapterType: 'Theory', estimatedMinutes: 120 },
  { subjectId: 'chemistry', slug: 'ch-7', chapterNumber: '7', title: 'রাসায়নিক বিক্রিয়া', chapterType: 'Theory', estimatedMinutes: 120 },
  { subjectId: 'chemistry', slug: 'ch-8', chapterNumber: '8', title: 'রসায়ন ও শক্তি', chapterType: 'Theory', estimatedMinutes: 120 },
  { subjectId: 'chemistry', slug: 'ch-9', chapterNumber: '9', title: 'এসিড-ক্ষারক সমতা', chapterType: 'Theory', estimatedMinutes: 120 },
  { subjectId: 'chemistry', slug: 'ch-10', chapterNumber: '10', title: 'খনিজ সম্পদ: ধাতু-অধাতু', chapterType: 'Theory', estimatedMinutes: 120 },
  { subjectId: 'chemistry', slug: 'ch-11', chapterNumber: '11', title: 'খনিজ সম্পদ: জীবাশ্ম', chapterType: 'Theory', estimatedMinutes: 120 },
  { subjectId: 'chemistry', slug: 'ch-12', chapterNumber: '12', title: 'আমাদের জীবনে রসায়ন', chapterType: 'Theory', estimatedMinutes: 90 },

  // === ৭. গণিত (General Mathematics) — 17 ===
  { subjectId: 'general-math', slug: 'ch-1', chapterNumber: '1', title: 'বাস্তব সংখ্যা', chapterType: 'Mathematics', estimatedMinutes: 150 },
  { subjectId: 'general-math', slug: 'ch-2', chapterNumber: '2', title: 'সেট ও ফাংশন', chapterType: 'Mathematics', estimatedMinutes: 150 },
  { subjectId: 'general-math', slug: 'ch-3', chapterNumber: '3', title: 'বীজগাণিতিক রাশি', chapterType: 'Mathematics', estimatedMinutes: 150 },
  { subjectId: 'general-math', slug: 'ch-4', chapterNumber: '4', title: 'সূচক ও লগারিদম', chapterType: 'Mathematics', estimatedMinutes: 150 },
  { subjectId: 'general-math', slug: 'ch-5', chapterNumber: '5', title: 'এক চলকবিশিষ্ট সমীকরণ', chapterType: 'Mathematics', estimatedMinutes: 120 },
  { subjectId: 'general-math', slug: 'ch-6', chapterNumber: '6', title: 'রেখা, কোণ ও ত্রিভুজ', chapterType: 'Mathematics', estimatedMinutes: 150 },
  { subjectId: 'general-math', slug: 'ch-7', chapterNumber: '7', title: 'ব্যবহারিক জ্যামিতি', chapterType: 'Mathematics', estimatedMinutes: 120 },
  { subjectId: 'general-math', slug: 'ch-8', chapterNumber: '8', title: 'বৃত্ত', chapterType: 'Mathematics', estimatedMinutes: 150 },
  { subjectId: 'general-math', slug: 'ch-9', chapterNumber: '9', title: 'ত্রিকোণমিতিক অনুপাত', chapterType: 'Mathematics', estimatedMinutes: 150 },
  { subjectId: 'general-math', slug: 'ch-10', chapterNumber: '10', title: 'দূরত্ব ও উচ্চতা', chapterType: 'Mathematics', estimatedMinutes: 120 },
  { subjectId: 'general-math', slug: 'ch-11', chapterNumber: '11', title: 'বীজগাণিতিক অনুপাত ও সমানুপাত', chapterType: 'Mathematics', estimatedMinutes: 150 },
  { subjectId: 'general-math', slug: 'ch-12', chapterNumber: '12', title: 'দুই চলকবিশিষ্ট সরল সহসমীকরণ', chapterType: 'Mathematics', estimatedMinutes: 150 },
  { subjectId: 'general-math', slug: 'ch-13', chapterNumber: '13', title: 'সসীম ধারা', chapterType: 'Mathematics', estimatedMinutes: 150 },
  { subjectId: 'general-math', slug: 'ch-14', chapterNumber: '14', title: 'অনুপাত, সদৃশতা ও প্রতিসমতা', chapterType: 'Mathematics', estimatedMinutes: 120 },
  { subjectId: 'general-math', slug: 'ch-15', chapterNumber: '15', title: 'ক্ষেত্রফল সম্পর্কিত উপপাদ্য ও সম্পাদ্য', chapterType: 'Mathematics', estimatedMinutes: 150 },
  { subjectId: 'general-math', slug: 'ch-16', chapterNumber: '16', title: 'পরিমিতি', chapterType: 'Mathematics', estimatedMinutes: 150 },
  { subjectId: 'general-math', slug: 'ch-17', chapterNumber: '17', title: 'পরিসংখ্যান', chapterType: 'Mathematics', estimatedMinutes: 120 },

  // === ৮. উচ্চতর গণিত (Higher Mathematics) — 14 ===
  { subjectId: 'higher-math', slug: 'ch-1', chapterNumber: '1', title: 'সেট ও ফাংশন', chapterType: 'Mathematics', estimatedMinutes: 150 },
  { subjectId: 'higher-math', slug: 'ch-2', chapterNumber: '2', title: 'বীজগাণিতিক রাশি', chapterType: 'Mathematics', estimatedMinutes: 150 },
  { subjectId: 'higher-math', slug: 'ch-3', chapterNumber: '3', title: 'জ্যামিতি', chapterType: 'Mathematics', estimatedMinutes: 150 },
  { subjectId: 'higher-math', slug: 'ch-4', chapterNumber: '4', title: 'জ্যামিতিক অঙ্কন', chapterType: 'Mathematics', estimatedMinutes: 120 },
  { subjectId: 'higher-math', slug: 'ch-5', chapterNumber: '5', title: 'সমীকরণ', chapterType: 'Mathematics', estimatedMinutes: 150 },
  { subjectId: 'higher-math', slug: 'ch-6', chapterNumber: '6', title: 'অসমতা', chapterType: 'Mathematics', estimatedMinutes: 120 },
  { subjectId: 'higher-math', slug: 'ch-7', chapterNumber: '7', title: 'অসীম ধারা', chapterType: 'Mathematics', estimatedMinutes: 150 },
  { subjectId: 'higher-math', slug: 'ch-8', chapterNumber: '8', title: 'ত্রিকোণমিতি', chapterType: 'Mathematics', estimatedMinutes: 150 },
  { subjectId: 'higher-math', slug: 'ch-9', chapterNumber: '9', title: 'সূচকীয় ও লগারিদমীয় ফাংশন', chapterType: 'Mathematics', estimatedMinutes: 150 },
  { subjectId: 'higher-math', slug: 'ch-10', chapterNumber: '10', title: 'দ্বিপদী বিস্তৃতি', chapterType: 'Mathematics', estimatedMinutes: 150 },
  { subjectId: 'higher-math', slug: 'ch-11', chapterNumber: '11', title: 'স্থানাঙ্ক জ্যামিতি', chapterType: 'Mathematics', estimatedMinutes: 150 },
  { subjectId: 'higher-math', slug: 'ch-12', chapterNumber: '12', title: 'সমতলীয় ভেক্টর', chapterType: 'Mathematics', estimatedMinutes: 150 },
  { subjectId: 'higher-math', slug: 'ch-13', chapterNumber: '13', title: 'ঘন জ্যামিতি', chapterType: 'Mathematics', estimatedMinutes: 150 },
  { subjectId: 'higher-math', slug: 'ch-14', chapterNumber: '14', title: 'সম্ভাবনা', chapterType: 'Mathematics', estimatedMinutes: 120 },

  // === ৯. জীববিজ্ঞান (Biology) — 14 ===
  { subjectId: 'biology', slug: 'ch-1', chapterNumber: '1', title: 'জীবন পাঠ', chapterType: 'Theory', estimatedMinutes: 90 },
  { subjectId: 'biology', slug: 'ch-2', chapterNumber: '2', title: 'জীবকোষ ও টিস্যু', chapterType: 'Theory', estimatedMinutes: 120 },
  { subjectId: 'biology', slug: 'ch-3', chapterNumber: '3', title: 'কোষ বিভাজন', chapterType: 'Theory', estimatedMinutes: 120 },
  { subjectId: 'biology', slug: 'ch-4', chapterNumber: '4', title: 'জীবনীশক্তি', chapterType: 'Theory', estimatedMinutes: 120 },
  { subjectId: 'biology', slug: 'ch-5', chapterNumber: '5', title: 'খাদ্য, পুষ্টি এবং পরিপাক', chapterType: 'Theory', estimatedMinutes: 120 },
  { subjectId: 'biology', slug: 'ch-6', chapterNumber: '6', title: 'জীবে পরিবহন', chapterType: 'Theory', estimatedMinutes: 120 },
  { subjectId: 'biology', slug: 'ch-7', chapterNumber: '7', title: 'গ্যাসীয় বিনিময়', chapterType: 'Theory', estimatedMinutes: 120 },
  { subjectId: 'biology', slug: 'ch-8', chapterNumber: '8', title: 'রেচন প্রক্রিয়া', chapterType: 'Theory', estimatedMinutes: 120 },
  { subjectId: 'biology', slug: 'ch-9', chapterNumber: '9', title: 'দৃঢ়তা প্রদান ও চলন', chapterType: 'Theory', estimatedMinutes: 120 },
  { subjectId: 'biology', slug: 'ch-10', chapterNumber: '10', title: 'সমন্বয়', chapterType: 'Theory', estimatedMinutes: 120 },
  { subjectId: 'biology', slug: 'ch-11', chapterNumber: '11', title: 'জীবের প্রজনন', chapterType: 'Theory', estimatedMinutes: 120 },
  { subjectId: 'biology', slug: 'ch-12', chapterNumber: '12', title: 'জীবের বংশগতি ও জৈব অভিব্যক্তি', chapterType: 'Theory', estimatedMinutes: 120 },
  { subjectId: 'biology', slug: 'ch-13', chapterNumber: '13', title: 'জীবের পরিবেশ', chapterType: 'Theory', estimatedMinutes: 90 },
  { subjectId: 'biology', slug: 'ch-14', chapterNumber: '14', title: 'জীবপ্রযুক্তি', chapterType: 'Theory', estimatedMinutes: 90 },

  // === ১০. বাংলাদেশ ও বিশ্বপরিচয় (Bangladesh and Global Studies) — 15 ===
  { subjectId: 'bgs', slug: 'ch-1', chapterNumber: '1', title: 'পূর্ব বাংলার আন্দোলন ও জাতীয়তাবাদের উত্থান (১৯৪৭-১৯৭০)', chapterType: 'Theory', estimatedMinutes: 90 },
  { subjectId: 'bgs', slug: 'ch-2', chapterNumber: '2', title: 'বাংলাদেশের স্বাধীনতা', chapterType: 'Theory', estimatedMinutes: 90 },
  { subjectId: 'bgs', slug: 'ch-3', chapterNumber: '3', title: 'সৌরজগৎ ও ভূমণ্ডল', chapterType: 'Theory', estimatedMinutes: 90 },
  { subjectId: 'bgs', slug: 'ch-4', chapterNumber: '4', title: 'বাংলাদেশের ভূপ্রকৃতি ও জলবায়ু', chapterType: 'Theory', estimatedMinutes: 90 },
  { subjectId: 'bgs', slug: 'ch-5', chapterNumber: '5', title: 'বাংলাদেশের নদ-নদী ও প্রাকৃতিক সম্পদ', chapterType: 'Theory', estimatedMinutes: 90 },
  { subjectId: 'bgs', slug: 'ch-6', chapterNumber: '6', title: 'রাষ্ট্র, নাগরিকতা ও আইন', chapterType: 'Theory', estimatedMinutes: 90 },
  { subjectId: 'bgs', slug: 'ch-7', chapterNumber: '7', title: 'বাংলাদেশ সরকারের বিভিন্ন অঙ্গ ও প্রশাসন ব্যবস্থা', chapterType: 'Theory', estimatedMinutes: 90 },
  { subjectId: 'bgs', slug: 'ch-8', chapterNumber: '8', title: 'বাংলাদেশের গণতন্ত্র ও নির্বাচন ব্যবস্থা', chapterType: 'Theory', estimatedMinutes: 90 },
  { subjectId: 'bgs', slug: 'ch-9', chapterNumber: '9', title: 'জাতিসংঘ ও বাংলাদেশ', chapterType: 'Theory', estimatedMinutes: 90 },
  { subjectId: 'bgs', slug: 'ch-10', chapterNumber: '10', title: 'জাতীয় সম্পদ ও অর্থনৈতিক ব্যবস্থা', chapterType: 'Theory', estimatedMinutes: 90 },
  { subjectId: 'bgs', slug: 'ch-11', chapterNumber: '11', title: 'অর্থনৈতিক নির্দেশকসমূহ ও বাংলাদেশের অর্থনীতির প্রকৃতি', chapterType: 'Theory', estimatedMinutes: 90 },
  { subjectId: 'bgs', slug: 'ch-12', chapterNumber: '12', title: 'বাংলাদেশ সরকারের অর্থ ও ব্যাংক ব্যবস্থা', chapterType: 'Theory', estimatedMinutes: 90 },
  { subjectId: 'bgs', slug: 'ch-13', chapterNumber: '13', title: 'বাংলাদেশের পরিবার কাঠামো ও সামাজিকীকরণ', chapterType: 'Theory', estimatedMinutes: 75 },
  { subjectId: 'bgs', slug: 'ch-14', chapterNumber: '14', title: 'বাংলাদেশের সামাজিক পরিবর্তন', chapterType: 'Theory', estimatedMinutes: 75 },
  { subjectId: 'bgs', slug: 'ch-15', chapterNumber: '15', title: 'বাংলাদেশের সামাজিক সমস্যা ও প্রতিকার', chapterType: 'Theory', estimatedMinutes: 90 },

  // === ১১. তথ্য ও যোগাযোগ প্রযুক্তি (ICT) — 6 ===
  { subjectId: 'ict', slug: 'ch-1', chapterNumber: '1', title: 'তথ্য ও যোগাযোগ প্রযুক্তি এবং আমাদের বাংলাদেশ', chapterType: 'Theory', estimatedMinutes: 75 },
  { subjectId: 'ict', slug: 'ch-2', chapterNumber: '2', title: 'কম্পিউটার রক্ষণাবেক্ষণ ও সাইবার নিরাপত্তা', chapterType: 'Theory', estimatedMinutes: 90 },
  { subjectId: 'ict', slug: 'ch-3', chapterNumber: '3', title: 'ইন্টারনেট ও ওয়েব পরিচিতি', chapterType: 'Theory', estimatedMinutes: 90 },
  { subjectId: 'ict', slug: 'ch-4', chapterNumber: '4', title: 'আমার লেখালেখি ও হিসাব', chapterType: 'Practical', estimatedMinutes: 90 },
  { subjectId: 'ict', slug: 'ch-5', chapterNumber: '5', title: 'মাল্টিমিডিয়া ও গ্রাফিক্স', chapterType: 'Practical', estimatedMinutes: 90 },
  { subjectId: 'ict', slug: 'ch-6', chapterNumber: '6', title: 'প্রোগ্রামিংয়ের মাধ্যমে সমস্যার সমাধান', chapterType: 'Practical', estimatedMinutes: 120 },

  // === ১২. ইসলাম ও নৈতিক শিক্ষা (Religion) — 5 ===
  { subjectId: 'religion', slug: 'ch-1', chapterNumber: '1', title: 'আকাইদ ও নৈতিক জীবন', chapterType: 'Theory', estimatedMinutes: 75 },
  { subjectId: 'religion', slug: 'ch-2', chapterNumber: '2', title: 'শরিয়তের উৎস', chapterType: 'Theory', estimatedMinutes: 75 },
  { subjectId: 'religion', slug: 'ch-3', chapterNumber: '3', title: 'ইবাদত', chapterType: 'Theory', estimatedMinutes: 75 },
  { subjectId: 'religion', slug: 'ch-4', chapterNumber: '4', title: 'আখলাক', chapterType: 'Theory', estimatedMinutes: 75 },
  { subjectId: 'religion', slug: 'ch-5', chapterNumber: '5', title: 'আদর্শ জীবনচরিত', chapterType: 'Theory', estimatedMinutes: 75 },
];

export const SYLLABUS_SEED_VERSION = 'ssc-bn-v1';

export function createDefaultChapters(nowIso = new Date().toISOString()): Chapter[] {
  const orderBySubject = new Map<string, number>();

  return RAW_SYLLABUS_SEEDS.map((entry) => {
    const nextOrder = (orderBySubject.get(entry.subjectId) ?? 0) + 1;
    orderBySubject.set(entry.subjectId, nextOrder);

    return {
      id: `ch-${entry.subjectId}-${entry.slug}`,
      subjectId: entry.subjectId,
      chapterNumber: entry.chapterNumber,
      title: entry.title,
      bengaliTitle: '',
      chapterType: entry.chapterType,
      priority: entry.priority ?? 'medium',
      status: 'not_started',
      estimatedMinutes: entry.estimatedMinutes,
      actualMinutes: 0,
      deadline: '',
      notes: entry.notes ?? '',
      sourcePage: '',
      displayOrder: nextOrder,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  });
}

/**
 * Returns default chapters that do not collide with existing chapters
 * (checked by deterministic ID or normalized subjectId + title).
 */
export function filterMissingDefaultChapters(
  existingChapters: Chapter[],
  defaults: Chapter[] = createDefaultChapters()
): Chapter[] {
  const existingIds = new Set(existingChapters.map((c) => c.id));
  const existingSubjectTitleKeys = new Set(
    existingChapters.map((c) => `${c.subjectId}::${normalizeChapterKey(c.title)}`)
  );

  return defaults.filter((ch) => {
    if (existingIds.has(ch.id)) return false;
    const key = `${ch.subjectId}::${normalizeChapterKey(ch.title)}`;
    return !existingSubjectTitleKeys.has(key);
  });
}

export function normalizeChapterKey(title: string): string {
  return title.trim().toLowerCase().replace(/\s+/g, ' ');
}
