/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { GoogleGenAI } from "@google/genai";
import { jsPDF } from "jspdf";
import { 
  Sparkles, 
  Download, 
  Printer, 
  RefreshCw, 
  Palette, 
  User, 
  BookOpen,
  Loader2,
  CheckCircle2,
  ChevronRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';

// Types
interface ColoringPage {
  id: number;
  url: string;
  prompt: string;
}

export default function App() {
  const [childName, setChildName] = useState('');
  const [theme, setTheme] = useState('');
  const [isColorMode, setIsColorMode] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [pages, setPages] = useState<ColoringPage[]>([]);
  const [error, setError] = useState<string | null>(null);

  const generatePages = async () => {
    if (!childName || !theme) return;

    setIsGenerating(true);
    setProgress(0);
    setPages([]);
    setError(null);

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const generatedPages: ColoringPage[] = [];

    try {
      // We want 5 distinct pages
      const pagePrompts = [
        `A central character of ${theme} in a simple setting`,
        `A close-up of a friendly ${theme} character`,
        `A scene with multiple ${theme} elements`,
        `An action scene featuring ${theme}`,
        `A beautiful landscape or pattern based on ${theme}`
      ];

      const stylePrompt = isColorMode 
        ? "Vibrant, colorful children's book illustration, bright happy colors, simple shapes, professional digital art style, clean lines, no complex textures."
        : "Coloring book page for children, black and white line art, thick black outlines, pure white background, no shading, no gradients, no gray areas, simple shapes, high contrast, professional illustration style, very clean lines.";

      for (let i = 0; i < pagePrompts.length; i++) {
        setProgress(Math.round(((i) / pagePrompts.length) * 100));
        
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash-image',
          contents: {
            parts: [
              {
                text: `${pagePrompts[i]}, ${stylePrompt}`,
              },
            ],
          },
          config: {
            imageConfig: {
              aspectRatio: "3:4",
            },
          },
        });

        let imageUrl = '';
        for (const part of response.candidates?.[0]?.content?.parts || []) {
          if (part.inlineData) {
            imageUrl = `data:image/png;base64,${part.inlineData.data}`;
            break;
          }
        }

        if (imageUrl) {
          generatedPages.push({
            id: i + 1,
            url: imageUrl,
            prompt: pagePrompts[i]
          });
          setPages([...generatedPages]);
        } else {
          throw new Error(`Failed to generate page ${i + 1}`);
        }
      }

      setProgress(100);
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 }
      });
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Something went wrong during generation.");
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadPDF = async () => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'px',
      format: [450, 600] // Matching 3:4 aspect ratio
    });

    // Cover Page
    doc.setFillColor(250, 250, 250);
    doc.rect(0, 0, 450, 600, 'F');
    
    doc.setTextColor(40, 40, 40);
    doc.setFontSize(32);
    doc.text(`${childName}'s`, 225, 150, { align: 'center' });
    
    doc.setFontSize(48);
    doc.text("Coloring Book", 225, 210, { align: 'center' });
    
    doc.setFontSize(24);
    doc.setTextColor(100, 100, 100);
    doc.text(`Theme: ${theme}`, 225, 260, { align: 'center' });

    // Add a border to the cover
    doc.setLineWidth(10);
    doc.setDrawColor(0, 0, 0);
    doc.rect(20, 20, 410, 560);

    // Add generated pages
    for (let i = 0; i < pages.length; i++) {
      doc.addPage([450, 600], 'portrait');
      doc.addImage(pages[i].url, 'PNG', 0, 0, 450, 600);
    }

    doc.save(`${childName}_Coloring_Book.pdf`);
  };

  return (
    <div className="min-h-screen bg-[#FDFCF8] text-[#2D2D2D] font-sans selection:bg-orange-100">
      {/* Header */}
      <header className="border-b border-black/5 bg-white/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-orange-500 rounded-xl flex items-center justify-center text-white shadow-lg shadow-orange-200">
              <Palette size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">Coloring Book Creator</h1>
              <p className="text-xs text-black/40 font-medium uppercase tracking-wider">AI Powered Imagination</p>
            </div>
          </div>
          
          {pages.length > 0 && !isGenerating && (
            <button 
              onClick={downloadPDF}
              className="flex items-center gap-2 bg-black text-white px-5 py-2.5 rounded-full font-semibold hover:bg-black/80 transition-all active:scale-95 shadow-xl shadow-black/10"
            >
              <Download size={18} />
              Download PDF
            </button>
          )}
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-12">
        <div className="grid lg:grid-cols-[400px_1fr] gap-12">
          {/* Controls */}
          <section className="space-y-8">
            <div className="bg-white p-8 rounded-3xl border border-black/5 shadow-sm space-y-6">
              <div className="space-y-2">
                <label className="text-sm font-bold uppercase tracking-widest text-black/40 flex items-center gap-2">
                  <User size={14} /> Child's Name
                </label>
                <input 
                  type="text" 
                  value={childName}
                  onChange={(e) => setChildName(e.target.value)}
                  placeholder="e.g. Leo"
                  className="w-full px-4 py-3 rounded-xl bg-black/5 border-transparent focus:bg-white focus:border-orange-500 focus:ring-4 focus:ring-orange-100 transition-all outline-none text-lg font-medium"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-bold uppercase tracking-widest text-black/40 flex items-center gap-2">
                  <Sparkles size={14} /> Book Theme
                </label>
                <textarea 
                  value={theme}
                  onChange={(e) => setTheme(e.target.value)}
                  placeholder="e.g. Space Dinosaurs, Underwater Kingdom, Magic Forest..."
                  rows={3}
                  className="w-full px-4 py-3 rounded-xl bg-black/5 border-transparent focus:bg-white focus:border-orange-500 focus:ring-4 focus:ring-orange-100 transition-all outline-none text-lg font-medium resize-none"
                />
              </div>

              <div className="flex items-center justify-between p-4 bg-black/5 rounded-xl border border-transparent hover:border-orange-200 transition-all">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${isColorMode ? 'bg-orange-500 text-white' : 'bg-black/10 text-black/40'}`}>
                    <Palette size={20} />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold">Color Mode</h4>
                    <p className="text-xs text-black/40 font-medium">Generate vibrant colored pages</p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsColorMode(!isColorMode)}
                  className={`relative w-12 h-6 rounded-full transition-colors ${isColorMode ? 'bg-orange-500' : 'bg-black/20'}`}
                >
                  <motion.div 
                    className="absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow-sm"
                    animate={{ x: isColorMode ? 24 : 0 }}
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  />
                </button>
              </div>

              <button 
                onClick={generatePages}
                disabled={isGenerating || !childName || !theme}
                className="w-full py-4 bg-orange-500 text-white rounded-2xl font-bold text-lg shadow-lg shadow-orange-200 hover:bg-orange-600 disabled:opacity-50 disabled:hover:bg-orange-500 transition-all flex items-center justify-center gap-3 active:scale-[0.98]"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="animate-spin" />
                    Creating Magic...
                  </>
                ) : (
                  <>
                    <BookOpen size={20} />
                    Generate Book
                  </>
                )}
              </button>

              {error && (
                <div className="p-4 bg-red-50 border border-red-100 text-red-600 rounded-xl text-sm font-medium">
                  {error}
                </div>
              )}
            </div>

            <div className="bg-orange-50 p-6 rounded-3xl border border-orange-100">
              <h3 className="font-bold text-orange-800 mb-2 flex items-center gap-2">
                <Printer size={18} /> {isColorMode ? 'Viewing Tips' : 'Printing Tips'}
              </h3>
              <ul className="text-sm text-orange-700/80 space-y-2 font-medium">
                {isColorMode ? (
                  <>
                    <li>• Perfect for digital storybooks</li>
                    <li>• Use high-quality photo paper if printing</li>
                    <li>• Great for inspiration and reference</li>
                  </>
                ) : (
                  <>
                    <li>• Use thick paper or cardstock for markers</li>
                    <li>• Print in "Black & White" mode to save ink</li>
                    <li>• Select "Fit to Page" in your printer settings</li>
                  </>
                )}
              </ul>
            </div>
          </section>

          {/* Preview Area */}
          <section className="space-y-8">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold tracking-tight flex items-center gap-3">
                Book Preview 
                {pages.length > 0 && <span className="text-orange-500 text-sm bg-orange-100 px-3 py-1 rounded-full">{pages.length} Pages</span>}
              </h2>
              {isGenerating && (
                <div className="flex items-center gap-3 text-sm font-bold text-black/40">
                  <div className="w-32 h-2 bg-black/5 rounded-full overflow-hidden">
                    <motion.div 
                      className="h-full bg-orange-500"
                      initial={{ width: 0 }}
                      animate={{ width: `${progress}%` }}
                    />
                  </div>
                  {progress}%
                </div>
              )}
            </div>

            <AnimatePresence mode="wait">
              {pages.length === 0 && !isGenerating ? (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="aspect-[3/4] border-2 border-dashed border-black/10 rounded-[40px] flex flex-col items-center justify-center text-center p-12 bg-white/50"
                >
                  <div className="w-20 h-20 bg-black/5 rounded-full flex items-center justify-center mb-6 text-black/20">
                    <BookOpen size={40} />
                  </div>
                  <h3 className="text-xl font-bold mb-2">Your book will appear here</h3>
                  <p className="text-black/40 max-w-xs mx-auto font-medium">
                    Enter a name and theme to start generating your custom coloring book.
                  </p>
                </motion.div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Cover Preview */}
                  {pages.length > 0 && (
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="aspect-[3/4] bg-white rounded-3xl border border-black/5 shadow-xl overflow-hidden relative group"
                    >
                      <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center border-[12px] border-black m-4">
                        <span className="text-2xl font-bold mb-2">{childName}'s</span>
                        <h3 className="text-4xl font-black uppercase leading-tight mb-4">Coloring Book</h3>
                        <div className="w-12 h-1 bg-black mb-4" />
                        <span className="text-sm font-bold text-black/40 uppercase tracking-widest">{theme}</span>
                      </div>
                      <div className="absolute top-6 right-6 bg-black text-white text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-tighter">
                        Cover Page
                      </div>
                    </motion.div>
                  )}

                  {/* Generated Pages */}
                  {pages.map((page, index) => (
                    <motion.div 
                      key={page.id}
                      initial={{ opacity: 0, scale: 0.9, y: 20 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="aspect-[3/4] bg-white rounded-3xl border border-black/5 shadow-xl overflow-hidden relative group"
                    >
                      <img 
                        src={page.url} 
                        alt={`Coloring page ${index + 1}`}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute bottom-4 right-4 bg-white/90 backdrop-blur px-3 py-1.5 rounded-full text-xs font-bold border border-black/5 shadow-sm">
                        Page {index + 1}
                      </div>
                    </motion.div>
                  ))}

                  {/* Loading Placeholder */}
                  {isGenerating && pages.length < 5 && (
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="aspect-[3/4] bg-black/5 rounded-3xl flex flex-col items-center justify-center border-2 border-dashed border-black/10"
                    >
                      <Loader2 className="animate-spin text-orange-500 mb-4" size={32} />
                      <p className="text-sm font-bold text-black/40">Drawing Page {pages.length + 1}...</p>
                    </motion.div>
                  )}
                </div>
              )}
            </AnimatePresence>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-5xl mx-auto px-6 py-12 border-t border-black/5 text-center">
        <p className="text-sm font-bold text-black/20 uppercase tracking-widest">
          Created with Gemini AI & Love
        </p>
      </footer>
    </div>
  );
}
