import React, { useEffect, useState } from 'react';
import { CollectionItem } from '../types';
import { getCollection } from '../services/storage';

interface CollectionProps {
  onBack: () => void;
}

const Collection: React.FC<CollectionProps> = ({ onBack }) => {
  const [items, setItems] = useState<CollectionItem[]>([]);

  useEffect(() => {
    setItems(getCollection());
  }, []);

  return (
    <div className="absolute inset-0 z-40 bg-[#050505] overflow-y-auto hide-scrollbar">
      <div className="sticky top-0 z-10 glass-heavy p-4 flex justify-between items-center">
        <h2 className="font-cinzel text-xl text-white/80 tracking-widest">Archive</h2>
        <button 
          onClick={onBack}
          className="w-10 h-10 rounded-full glass flex items-center justify-center text-white/80 active:scale-95 transition-transform"
        >
          ✕
        </button>
      </div>

      <div className="p-4 columns-2 md:columns-3 lg:columns-4 gap-4 space-y-4">
        {items.length === 0 && (
          <div className="col-span-full h-64 flex items-center justify-center text-white/30 italic font-serif-display">
            The void is empty.
          </div>
        )}
        
        {items.map((item) => (
          <div 
            key={item.id} 
            className="break-inside-avoid relative group rounded-lg overflow-hidden glass border-0"
          >
            <img 
              src={item.imageUrl} 
              alt={item.word}
              className="w-full h-auto object-cover opacity-80 group-hover:opacity-100 transition-opacity duration-500"
            />
            <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black to-transparent opacity-100">
              <h3 className="font-serif-display text-lg text-white">{item.word}</h3>
              <p className="text-xs text-white/60 truncate italic">{item.definition}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Collection;
