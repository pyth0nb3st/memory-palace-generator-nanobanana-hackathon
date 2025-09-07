
import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import type { Idea } from './types';
import { generateIdeas, generateImagePrompt, generatePalaceImage, askQuestionAboutText, generateWalkthrough } from './services/geminiService';
import { marked } from 'marked';

const Loader: React.FC = () => (
    <div className="flex justify-center items-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-400"></div>
    </div>
);

const AskIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 24 24" fill="currentColor">
        <path fillRule="evenodd" d="M2.25 12c0-5.385 4.365-9.75 9.75-9.75s9.75 4.365 9.75 9.75-4.365 9.75-9.75 9.75S2.25 17.385 2.25 12zm11.378-3.917c-.882 0-1.623.57-1.935 1.372a.75.75 0 001.448.574c.123-.374.469-.646.887-.646.552 0 1 .448 1 1s-.448 1-1 1h-.283a.75.75 0 000 1.5h.283c1.381 0 2.5-1.119 2.5-2.5s-1.119-2.5-2.5-2.5zM12 15.75a1.125 1.125 0 100 2.25 1.125 1.125 0 000-2.25z" clipRule="evenodd" />
    </svg>
);


const Section: React.FC<{ title: string; step: number | string; children: React.ReactNode }> = ({ title, step, children }) => (
    <div className="bg-gray-800/50 rounded-lg p-6 shadow-lg backdrop-blur-sm border border-gray-700/50">
        <div className="flex items-center mb-4">
            <div className="flex-shrink-0 bg-cyan-500 text-gray-900 rounded-full h-8 w-8 flex items-center justify-center font-bold text-lg">
                {step}
            </div>
            <h2 className="ml-4 text-2xl text-white font-semibold tracking-tight">{title}</h2>
        </div>
        {children}
    </div>
);

const QAModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    context: string;
}> = ({ isOpen, onClose, context }) => {
    const [question, setQuestion] = useState('');
    const [answer, setAnswer] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const modalRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!isOpen) {
            setQuestion('');
            setAnswer('');
            setError('');
            setIsLoading(false);
        }
    }, [isOpen]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
                onClose();
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [onClose]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!question.trim()) return;
        setIsLoading(true);
        setError('');
        setAnswer('');
        try {
            const result = await askQuestionAboutText(context, question);
            setAnswer(result);
        } catch (e: any) {
            setError(e.message);
        } finally {
            setIsLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center z-50 p-4" aria-modal="true" role="dialog">
            <div ref={modalRef} className="bg-gray-800 border border-gray-700 rounded-lg shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
                <header className="flex justify-between items-center p-4 border-b border-gray-700 flex-shrink-0">
                    <h2 className="text-xl font-semibold text-white">Ask AI about the selected text</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors" aria-label="Close modal">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </header>
                <div className="p-6 overflow-y-auto space-y-6">
                    <div>
                        <h3 className="text-sm font-semibold text-gray-400 mb-2">SELECTED TEXT</h3>
                        <blockquote className="p-4 bg-gray-900/70 border-l-4 border-cyan-500 text-gray-300 rounded-r-md max-h-40 overflow-y-auto">
                            {context}
                        </blockquote>
                    </div>

                    <form onSubmit={handleSubmit}>
                        <label htmlFor="qa-question" className="text-sm font-semibold text-gray-400 mb-2 block">QUESTION</label>
                        <textarea
                            id="qa-question"
                            value={question}
                            onChange={(e) => setQuestion(e.target.value)}
                            placeholder="Type your question here..."
                            className="w-full h-24 p-3 bg-gray-900/70 border border-gray-600 rounded-md focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-colors duration-200 resize-y"
                            required
                        />
                        <button type="submit" disabled={isLoading} className="btn-primary w-full mt-4">
                            {isLoading ? <Loader /> : 'Ask AI'}
                        </button>
                    </form>

                    {error && <div className="bg-red-900/50 border border-red-700 text-red-300 px-4 py-3 rounded-md text-sm">{error}</div>}

                     {(isLoading && !answer) && (
                         <div className="flex flex-col items-center justify-center p-4">
                             <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-cyan-400"></div>
                             <p className="mt-2 text-gray-400">Finding an answer...</p>
                         </div>
                     )}

                    {answer && (
                        <div>
                            <h3 className="text-sm font-semibold text-gray-400 mb-2">ANSWER</h3>
                            <div 
                                className="markdown-content p-4 bg-gray-900/70 border border-gray-600 rounded-md"
                                dangerouslySetInnerHTML={{ __html: marked.parse(answer) }}
                            />
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};


const App: React.FC = () => {
    const [content, setContent] = useState<string>('');
    const [ideasMarkdown, setIdeasMarkdown] = useState<string>('');
    const [imageUrl, setImageUrl] = useState<string>('');
    const [walkthrough, setWalkthrough] = useState<string>('');
    const [isGeneratingIdeas, setIsGeneratingIdeas] = useState<boolean>(false);
    const [isGeneratingFlashcard, setIsGeneratingFlashcard] = useState<boolean>(false);
    const [isGeneratingAll, setIsGeneratingAll] = useState<boolean>(false);
    const [error, setError] = useState<string>('');
    const [isCardFlipped, setIsCardFlipped] = useState<boolean>(false);

    const [qaModalOpen, setQaModalOpen] = useState<boolean>(false);
    const [selectedText, setSelectedText] = useState<string>('');
    const [qaButtonPosition, setQaButtonPosition] = useState<{ top: number; left: number } | null>(null);

    const ideas: Idea[] = useMemo(() => {
        if (!ideasMarkdown) return [];
        return ideasMarkdown
            .split('\n')
            .map(row => row.trim())
            .filter(row => row.startsWith('|') && !row.includes('---'))
            .slice(1) // skip header
            .map(row => {
                const columns = row.split('|').map(c => c.trim()).filter(Boolean);
                if (columns.length === 3) {
                    return { idea: columns[0], object: columns[1], rationale: columns[2] };
                }
                return null;
            })
            .filter((item): item is Idea => item !== null);
    }, [ideasMarkdown]);

    const handleGenerateIdeas = useCallback(async () => {
        if (!content.trim()) {
            setError('Please enter some content to memorize.');
            return;
        }
        setIsGeneratingIdeas(true);
        setError('');
        setIdeasMarkdown('');
        setImageUrl('');
        setWalkthrough('');
        setIsCardFlipped(false);
        try {
            const result = await generateIdeas(content);
            setIdeasMarkdown(result);
        } catch (e: any) {
            setError(e.message);
        } finally {
            setIsGeneratingIdeas(false);
        }
    }, [content]);

    const handleCreateFlashcard = useCallback(async () => {
        if (!ideasMarkdown) {
            setError('Please generate ideas first.');
            return;
        }
        setIsGeneratingFlashcard(true);
        setError('');
        setImageUrl('');
        setWalkthrough('');
        setIsCardFlipped(false);
        try {
            const imagePrompt = await generateImagePrompt(ideasMarkdown);
            const imageUrlResult = await generatePalaceImage(imagePrompt);
            const walkthroughResult = await generateWalkthrough(ideasMarkdown, imagePrompt);

            setImageUrl(imageUrlResult);
            setWalkthrough(walkthroughResult);
        } catch (e: any) {
            setError(e.message);
        } finally {
            setIsGeneratingFlashcard(false);
        }
    }, [ideasMarkdown]);
    
    const handleGenerateAll = useCallback(async () => {
        if (!content.trim()) {
            setError('Please enter some content to memorize.');
            return;
        }
        setIsGeneratingAll(true);
        setError('');
        setIdeasMarkdown('');
        setImageUrl('');
        setWalkthrough('');
        setIsCardFlipped(false);
        try {
            // Step 1: Generate Ideas
            const ideasResult = await generateIdeas(content);
            setIdeasMarkdown(ideasResult);

            // Step 2: Create Flashcard
            const imagePrompt = await generateImagePrompt(ideasResult);
            const imageUrlResult = await generatePalaceImage(imagePrompt);
            const walkthroughResult = await generateWalkthrough(ideasResult, imagePrompt);

            setImageUrl(imageUrlResult);
            setWalkthrough(walkthroughResult);
        } catch (e: any) {
            setError(e.message);
        } finally {
            setIsGeneratingAll(false);
        }
    }, [content]);


    const handleTextSelection = useCallback(() => {
        const selection = window.getSelection();
        const text = selection?.toString().trim() ?? '';
        if (text && text.length > 5) {
            const range = selection?.getRangeAt(0);
            if (range) {
                const rect = range.getBoundingClientRect();
                setQaButtonPosition({
                    top: window.scrollY + rect.top - 40,
                    left: window.scrollX + rect.left + (rect.width / 2),
                });
                setSelectedText(text);
            }
        } else {
            setQaButtonPosition(null);
        }
    }, []);

    useEffect(() => {
        document.addEventListener('mouseup', handleTextSelection);
        return () => {
            document.removeEventListener('mouseup', handleTextSelection);
        };
    }, [handleTextSelection]);
    
    useEffect(() => {
        setIsCardFlipped(false);
    }, [imageUrl]);

    const openQAModal = () => {
        if (selectedText) {
            setQaModalOpen(true);
            setQaButtonPosition(null);
        }
    };

    const isLoading = isGeneratingIdeas || isGeneratingFlashcard || isGeneratingAll;

    return (
        <>
            <div className="min-h-screen bg-gray-900 bg-gradient-to-br from-gray-900 to-slate-800 text-gray-200 p-4 sm:p-8">
                <div className="max-w-7xl mx-auto">
                    <header className="text-center mb-10">
                        <h1 className="text-5xl md:text-6xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500">
                            Memory Palace Generator
                        </h1>
                        <p className="mt-4 text-lg text-gray-400 max-w-2xl mx-auto">
                            Transform abstract knowledge into a vivid, unforgettable mental space.
                        </p>
                    </header>

                    <div className="space-y-8">
                        <div className="bg-gray-800/50 rounded-lg p-6 shadow-lg backdrop-blur-sm border border-gray-700/50">
                            <label htmlFor="content" className="block text-2xl mb-4 font-semibold tracking-tight text-white">
                                Content to Memorize
                            </label>
                            <textarea
                                id="content"
                                value={content}
                                onChange={(e) => setContent(e.target.value)}
                                placeholder="Paste the text, concepts, or facts you want to commit to memory here..."
                                className="w-full h-40 p-4 bg-gray-900/70 border border-gray-600 rounded-md focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-colors duration-200 resize-y"
                            />
                        </div>
                        
                        <div className="space-y-4">
                             <button onClick={handleGenerateAll} disabled={isLoading} className="btn-primary w-full text-lg py-4">
                                {isGeneratingAll ? <Loader /> : 'Generate Memory Palace (All in One)'}
                            </button>
                            <div className="relative flex items-center">
                                <div className="flex-grow border-t border-gray-600"></div>
                                <span className="flex-shrink mx-4 text-gray-500 text-sm">OR</span>
                                <div className="flex-grow border-t border-gray-600"></div>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <button onClick={handleGenerateIdeas} disabled={isLoading} className="btn-secondary">
                                    {isGeneratingIdeas ? <Loader /> : 'Step 1: Generate Ideas'}
                                </button>
                                <button onClick={handleCreateFlashcard} disabled={isLoading || !ideasMarkdown} className="btn-secondary">
                                    {isGeneratingFlashcard ? <Loader /> : 'Step 2: Create Flashcard'}
                                </button>
                            </div>
                        </div>

                        {error && <div className="bg-red-900/50 border border-red-700 text-red-300 px-4 py-3 rounded-md text-center">{error}</div>}

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
                            <div className="space-y-8">
                                { (isLoading || ideas.length > 0) && (
                                    <Section title="Ideas & Objects" step={1}>
                                        {isGeneratingIdeas || (isGeneratingAll && !ideasMarkdown) ? <Loader /> : (
                                            ideas.length > 0 &&
                                            <div className="overflow-x-auto">
                                                <table className="w-full text-left">
                                                    <thead className="text-xs text-cyan-300 uppercase bg-gray-700/50">
                                                        <tr>
                                                            <th className="px-4 py-3">Idea</th>
                                                            <th className="px-4 py-3">Symbolic Object</th>
                                                            <th className="px-4 py-3">Rationale</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {ideas.map((item, index) => (
                                                            <tr key={index} className="border-b border-gray-700 hover:bg-gray-700/30">
                                                                <td className="px-4 py-3 font-medium text-gray-100">{item.idea}</td>
                                                                <td className="px-4 py-3">{item.object}</td>
                                                                <td className="px-4 py-3 text-gray-400">{item.rationale}</td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        )}
                                    </Section>
                                )}
                            </div>
                            
                            <div className="space-y-8">
                                { (isGeneratingFlashcard || isGeneratingAll || imageUrl) && (
                                    <Section title="Memory Palace Flashcard" step={2}>
                                        { (isGeneratingFlashcard || isGeneratingAll) && !imageUrl && (
                                            <div className="flex flex-col items-center justify-center h-96">
                                                <Loader />
                                                <p className="mt-4 text-gray-400 text-center">Building your palace... <br/>This may take a moment.</p>
                                            </div>
                                        )}
                                        
                                        { imageUrl && (
                                            <>
                                                <div className="flashcard-container">
                                                    <div className={`flashcard-inner ${isCardFlipped ? 'flipped' : ''}`}>
                                                        <div className="flashcard-front">
                                                            <img src={imageUrl} alt="Generated Memory Palace" className="w-full h-full rounded-lg shadow-2xl object-cover" />
                                                        </div>
                                                        <div className="flashcard-back">
                                                            {walkthrough ? (
                                                                <div className="p-4 bg-gray-900/70 border border-gray-600 rounded-md text-gray-300 h-full overflow-y-auto w-full">
                                                                    <h3 className="text-xl text-white font-semibold tracking-tight mb-4 text-center">Palace Walkthrough</h3>
                                                                    <div 
                                                                        className="markdown-content"
                                                                        dangerouslySetInnerHTML={{ __html: marked.parse(walkthrough) }}
                                                                    />
                                                                </div>
                                                            ) : (
                                                                <div className="flex flex-col items-center justify-center h-full text-gray-400 text-center p-4">
                                                                    <Loader/>
                                                                    <p className="mt-4">Crafting your memory journey...</p>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>

                                                {walkthrough && !isLoading && (
                                                    <button onClick={() => setIsCardFlipped(!isCardFlipped)} className="btn-secondary w-full mt-4">
                                                        {isCardFlipped ? 'View Palace Image' : 'Begin Walkthrough'}
                                                    </button>
                                                )}
                                            </>
                                        )}
                                    </Section>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
                <style>{`
                    .btn-primary {
                        @apply px-4 py-3 font-semibold text-white bg-cyan-600 rounded-md shadow-md hover:bg-cyan-700 disabled:bg-gray-600 disabled:text-gray-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center;
                    }
                    .btn-secondary {
                        @apply px-4 py-3 font-semibold text-cyan-300 bg-gray-700/50 border border-gray-600 rounded-md shadow-md hover:bg-gray-700 disabled:bg-gray-800 disabled:text-gray-500 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center;
                    }
                    .flashcard-container {
                        perspective: 1200px;
                        width: 100%;
                        aspect-ratio: 1 / 1;
                    }
                    .flashcard-inner {
                        position: relative;
                        width: 100%;
                        height: 100%;
                        transition: transform 0.8s;
                        transform-style: preserve-3d;
                    }
                    .flashcard-inner.flipped {
                        transform: rotateY(180deg);
                    }
                    .flashcard-front, .flashcard-back {
                        position: absolute;
                        width: 100%;
                        height: 100%;
                        -webkit-backface-visibility: hidden;
                        backface-visibility: hidden;
                        display: flex;
                        flex-direction: column;
                        align-items: center;
                        justify-content: center;
                        overflow: hidden;
                        border-radius: 0.5rem;
                    }
                    .flashcard-back {
                        transform: rotateY(180deg);
                        background-color: #1f2937;
                        padding: 1rem;
                    }
                    .markdown-content {
                        color: #d1d5db; /* gray-300 */
                        font-size: 0.95rem;
                    }
                    .markdown-content h1, .markdown-content h2, .markdown-content h3 {
                        font-family: 'Playfair Display', serif;
                        color: #fff;
                        margin-bottom: 0.5em;
                        margin-top: 1em;
                    }
                    .markdown-content h1 { font-size: 1.875rem; }
                    .markdown-content h2 { font-size: 1.5rem; }
                    .markdown-content h3 { font-size: 1.25rem; }
                    .markdown-content p {
                        margin-bottom: 1em;
                        line-height: 1.6;
                    }
                    .markdown-content ul, .markdown-content ol {
                        margin-left: 1.5em;
                        margin-bottom: 1em;
                    }
                    .markdown-content ul {
                        list-style-type: disc;
                    }
                    .markdown-content ol {
                        list-style-type: decimal;
                    }
                    .markdown-content li {
                        margin-bottom: 0.5em;
                    }
                    .markdown-content a {
                        color: #22d3ee; /* cyan-400 */
                        text-decoration: underline;
                    }
                    .markdown-content a:hover {
                        color: #67e8f9; /* cyan-300 */
                    }
                    .markdown-content strong, .markdown-content b {
                        font-weight: 600;
                        color: #fff;
                    }
                    .markdown-content code {
                        background-color: #111827; /* gray-900 */
                        padding: 0.2em 0.4em;
                        border-radius: 0.25rem;
                        font-family: monospace;
                    }
                    .markdown-content blockquote {
                        border-left: 4px solid #06b6d4; /* cyan-500 */
                        padding-left: 1em;
                        margin-left: 0;
                        color: #d1d5db; /* gray-300 */
                        font-style: italic;
                    }
                `}</style>
            </div>
            {qaButtonPosition && (
                <button
                    onClick={openQAModal}
                    className="fixed bg-cyan-500 text-white rounded-full h-8 w-8 flex items-center justify-center shadow-lg hover:bg-cyan-600 transition-all duration-200 z-40"
                    style={{ top: `${qaButtonPosition.top}px`, left: `${qaButtonPosition.left}px`, transform: 'translateX(-50%)' }}
                    aria-label="Ask AI about selected text"
                >
                    <AskIcon className="w-5 h-5" />
                </button>
            )}
            <QAModal
                isOpen={qaModalOpen}
                onClose={() => setQaModalOpen(false)}
                context={selectedText}
            />
        </>
    );
};

export default App;