// Feature 3: Wellness Tips → opens YouTube on click

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ExternalLink, ChevronRight, X, Play } from 'lucide-react';
import { wellnessTips, WellnessTip } from '../data/wellnessTips';

export const WellnessTipsCard: React.FC = () => {
  const [preview, setPreview] = useState<WellnessTip | null>(null);

  const openVideo = (url: string) => {
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <>
      <div>
        <h3 className="font-bold text-stone-900 mb-3">Wellness Tips 🎥</h3>
        <div className="space-y-2">
          {wellnessTips.map(tip => (
            <motion.button
              key={tip.id}
              whileTap={{ scale: 0.98 }}
              onClick={() => setPreview(tip)}
              className={`w-full bg-gradient-to-r ${tip.color} border p-4 rounded-2xl flex items-center gap-4 text-left hover:shadow-md transition-all`}
            >
              <span className="text-2xl shrink-0">{tip.icon}</span>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-stone-900 text-sm">{tip.title}</p>
                <p className="text-xs text-stone-500 truncate">{tip.description}</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <Play size={12} className="text-stone-400" />
                <ChevronRight size={14} className="text-stone-300" />
              </div>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Preview Modal */}
      <AnimatePresence>
        {preview && (
          <div className="fixed inset-0 bg-stone-900/50 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-4">
            <motion.div
              initial={{ y: 60, opacity: 0, scale: 0.95 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 60, opacity: 0, scale: 0.95 }}
              className="bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <span className="text-3xl">{preview.icon}</span>
                  <div>
                    <h3 className="font-bold text-stone-900">{preview.title}</h3>
                    <p className="text-xs text-stone-400">{preview.description}</p>
                  </div>
                </div>
                <button onClick={() => setPreview(null)} className="p-2 text-stone-400 hover:text-stone-600">
                  <X size={18} />
                </button>
              </div>

              {/* YouTube thumbnail preview */}
              <div className="bg-stone-100 rounded-2xl overflow-hidden mb-5 relative group cursor-pointer"
                onClick={() => openVideo(preview.videoUrl)}>
                <div className="aspect-video flex items-center justify-center bg-gradient-to-br from-stone-100 to-stone-200">
                  <div className="w-16 h-16 bg-red-500 rounded-full flex items-center justify-center shadow-xl group-hover:scale-110 transition-transform">
                    <Play size={24} className="text-white ml-1" fill="white" />
                  </div>
                </div>
                <div className="absolute bottom-3 left-3 right-3 bg-stone-900/70 text-white text-xs px-3 py-1.5 rounded-xl backdrop-blur-sm">
                  Click to open on YouTube
                </div>
              </div>

              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={() => openVideo(preview.videoUrl)}
                className="w-full py-4 bg-red-500 text-white rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-red-200 hover:bg-red-600 transition-colors"
              >
                <Play size={18} fill="white" /> Watch on YouTube
                <ExternalLink size={14} className="opacity-70" />
              </motion.button>

              <button onClick={() => setPreview(null)}
                className="w-full py-3 text-stone-400 text-sm font-medium mt-2">
                Maybe later
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
