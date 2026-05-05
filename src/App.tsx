import React, { useState, useRef } from "react";
import { Upload, Scale, Gem, Ruler, RefreshCw, ChevronRight, Loader2, Info } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { estimateJewelryWeight, JewelryEstimation } from "./services/geminiService";

const DENSITIES = {
  silver: 10.4,
  gold10k: 11.5,
  gold14k: 13.0,
  gold18k: 15.5,
  platinum: 21.4,
};

const METAL_NAMES: Record<string, string> = {
  silver: "Silver 925",
  gold10k: "Gold 10kt",
  gold14k: "Gold 14kt",
  gold18k: "Gold 18kt",
  platinum: "Platinum 950",
};

export default function App() {
  const [image, setImage] = useState<string | null>(null);
  const [isEstimating, setIsEstimating] = useState(false);
  const [estimation, setEstimation] = useState<JewelryEstimation | null>(null);
  const [dimensions, setDimensions] = useState({
    widthMm: "",
    heightMm: "",
    depthMm: "",
    ringSize: "",
  });
  const [diamondDetails, setDiamondDetails] = useState({
    count: "",
    averageSizeMm: "",
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleEstimate = async () => {
    if (!image) return;
    setIsEstimating(true);
    try {
      const stoneCount = Number(diamondDetails.count) || 0;
      const stoneSize = Number(diamondDetails.averageSizeMm) || 0;

      const result = await estimateJewelryWeight(
        image,
        {
          widthMm: Number(dimensions.widthMm) || undefined,
          heightMm: Number(dimensions.heightMm) || undefined,
          depthMm: Number(dimensions.depthMm) || undefined,
          ringSize: dimensions.ringSize || undefined,
        },
        {
          count: stoneCount || undefined,
          averageSizeMm: stoneSize || undefined,
        }
      );

      // If user provided stone details, we override AI visual estimation with precise math
      if (stoneCount > 0 && stoneSize > 0) {
        // Industry formula: Diameter^2 * Depth * 0.0061 (approximating depth as 61% of diameter)
        const depth = stoneSize * 0.61;
        const preciseCarats = (stoneSize * stoneSize * depth * 0.0061) * stoneCount;
        result.estimatedDiamondCarats = preciseCarats;
      }

      setEstimation(result);
    } catch (error) {
      console.error(error);
      alert("Failed to estimate weight. Please try again.");
    } finally {
      setIsEstimating(false);
    }
  };

  const reset = () => {
    setImage(null);
    setEstimation(null);
    setDimensions({ widthMm: "", heightMm: "", depthMm: "" });
    setDiamondDetails({ count: "", averageSizeMm: "" });
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white border-b border-min-border px-8 py-4 flex justify-between items-center sticky top-0 z-10 shadow-sm">
        <div>
          <h1 className="text-lg font-semibold tracking-tight m-0">Jewelry Weight Estimator</h1>
          <p className="text-xs text-min-muted m-0">Precision manufacturing tool for gold, platinum, and silver</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="badge badge-metal">v2.4 Ready</span>
        </div>
      </header>

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-6 p-8 max-w-7xl mx-auto w-full">
        {/* Input Panel */}
        <section className="card flex flex-col gap-6">
          <div className="field">
            <span className="label">Reference Image</span>
            <div 
              onClick={() => !image && fileInputRef.current?.click()}
              className={`relative h-[220px] rounded-lg border-2 border-dashed flex flex-col items-center justify-center transition-all cursor-pointer overflow-hidden
                ${image ? 'border-transparent' : 'border-gray-200 hover:border-min-accent bg-min-field'}`}
            >
              {image ? (
                <>
                  <img src={image} alt="Jewelry Preview" className="w-full h-full object-cover" />
                  <button 
                    onClick={(e) => { e.stopPropagation(); setImage(null); }}
                    className="absolute top-2 right-2 bg-white/90 p-1.5 rounded shadow-sm hover:bg-white"
                  >
                    <RefreshCw size={14} className="text-min-text" />
                  </button>
                </>
              ) : (
                <div className="text-center px-6">
                  <Upload size={32} className="text-gray-300 mx-auto mb-3" />
                  <p className="text-[13px] text-gray-400">Drop CAD render or photo</p>
                </div>
              )}
              <input type="file" ref={fileInputRef} onChange={handleImageUpload} className="hidden" accept="image/*" />
            </div>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="field">
                <span className="label">Product Size (mm)</span>
                <div className="grid grid-cols-3 gap-1">
                  <input type="number" placeholder="W" value={dimensions.widthMm} onChange={e => setDimensions({...dimensions, widthMm: e.target.value})} />
                  <input type="number" placeholder="H" value={dimensions.heightMm} onChange={e => setDimensions({...dimensions, heightMm: e.target.value})} />
                  <input type="number" placeholder="D" value={dimensions.depthMm} onChange={e => setDimensions({...dimensions, depthMm: e.target.value})} />
                </div>
              </div>
              <div className="field">
                <span className="label">Ring Size</span>
                <input type="text" placeholder="US 7" value={dimensions.ringSize} onChange={e => setDimensions({...dimensions, ringSize: e.target.value})} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="field">
                <span className="label">Stone Qty</span>
                <input type="number" placeholder="Count" value={diamondDetails.count} onChange={e => setDiamondDetails({...diamondDetails, count: e.target.value})} />
              </div>
              <div className="field">
                <span className="label">Stone Size (mm)</span>
                <input type="number" step="0.1" placeholder="Avg mm" value={diamondDetails.averageSizeMm} onChange={e => setDiamondDetails({...diamondDetails, averageSizeMm: e.target.value})} />
              </div>
            </div>
          </div>

          <button
            onClick={handleEstimate}
            disabled={!image || isEstimating}
            className="w-full bg-min-text text-white py-3 rounded-md font-semibold text-sm cursor-pointer border-none mt-auto hover:bg-min-text/90 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
          >
            {isEstimating ? <Loader2 size={16} className="animate-spin" /> : "Generate Estimates"}
          </button>
        </section>

        {/* Results Panel */}
        <section className="card p-0 overflow-hidden flex flex-col h-full min-h-[500px]">
          <div className="p-6 pb-0">
            <span className="label">Estimation Matrix</span>
          </div>
          
          <AnimatePresence mode="wait">
            {!estimation ? (
              <motion.div 
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex-1 flex flex-col items-center justify-center text-center p-12 text-min-muted"
              >
                <Scale size={48} className="text-gray-200 mb-4" />
                <p className="text-sm">Ready for input. Upload an image to calculate weights.</p>
              </motion.div>
            ) : (
              <motion.div 
                key="results"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex-1 flex flex-col"
              >
                <div className="p-6">
                   <div className="bg-min-field p-4 rounded-lg border border-min-border mb-6">
                    <p className="text-xs text-min-text font-bold uppercase tracking-widest mb-2 flex items-center gap-2">
                       <Info size={12} className="text-min-accent" />
                       Technical Assessment
                    </p>
                    <p className="text-xs text-min-muted italic leading-relaxed mb-3">
                      "{estimation.designBrief}"
                    </p>
                    <div className="flex flex-wrap gap-2">
                       <span className={`badge ${estimation.isHollow ? 'bg-orange-50 text-orange-700' : 'bg-green-50 text-green-700'}`}>
                         Structure: {estimation.isHollow ? 'Hollow / Lightweight' : 'Solid Cast'}
                       </span>
                       <span className="badge badge-diamond">
                         AI Detected: {estimation.detectedStoneCount} x {estimation.detectedStoneSizeMm.toFixed(1)}mm stones
                       </span>
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table>
                    <thead>
                      <tr>
                        <th>Metal Type</th>
                        <th>Net Wt (g)</th>
                        <th>Dia Wt (ct)</th>
                        <th>Gross Wt (g)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(DENSITIES).map(([key, density], idx) => {
                        const metalWeightG = estimation.estimatedVolumeCm3 * density;
                        const diamondWeightG = estimation.estimatedDiamondCarats * 0.2;
                        const grossWeightG = metalWeightG + diamondWeightG;
                        const isMain = key === 'gold14k';

                        return (
                          <tr key={key} className={isMain ? 'bg-min-field font-semibold' : ''}>
                            <td className={isMain ? 'text-min-accent' : ''}>{METAL_NAMES[key]}</td>
                            <td>{metalWeightG.toFixed(2)}</td>
                            <td>{estimation.estimatedDiamondCarats.toFixed(2)}</td>
                            <td className="font-bold">{grossWeightG.toFixed(2)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="mt-auto p-6 border-t border-min-border flex justify-between items-center bg-gray-50/50">
                  <span className="text-[11px] text-min-muted uppercase font-bold tracking-wider">
                    Calculated at 3.52 g/cm³ diamond density
                  </span>
                  <div className="flex gap-2">
                    <span className="badge badge-diamond">Diamond: {(estimation.estimatedDiamondCarats * 0.2).toFixed(2)}g</span>
                    <span className="badge badge-metal">Volume: {estimation.estimatedVolumeCm3.toFixed(3)} cm³</span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </main>

      <footer className="px-8 py-4 text-[11px] text-min-muted flex justify-between border-t border-min-border mt-8">
        <span>* Estimations are approximate based on standard alloy densities. Visual AI volume analysis results.</span>
        <span>© 2026 Aura Processing Inc.</span>
      </footer>
    </div>
  );
}
