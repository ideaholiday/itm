import React, { useState, useEffect, useRef } from 'react';

interface AutocompleteProps {
    options: any[];
    labelKey: string;
    subLabelKey?: string;
    valueKey: string;
    placeholder: string;
    onSelect: (value: string) => void;
    onSearchTermChange?: (term: string) => void;
    initialValue?: string;
    initialLabel?: string;
    icon?: React.ReactNode;
    className?: string;
    displayFormat?: 'default' | 'city-code';
    inputClassName?: string;
    dropdownClassName?: string;
    suggestionLabel?: string;
    disableInternalFilter?: boolean;
    showValueBadge?: boolean;
}

export const Autocomplete: React.FC<AutocompleteProps> = ({
    options,
    labelKey,
    subLabelKey,
    valueKey,
    placeholder,
    onSelect,
    onSearchTermChange,
    initialValue = '',
    initialLabel = '',
    icon,
    className = '',
    displayFormat = 'city-code',
    inputClassName = '',
    dropdownClassName = '',
    suggestionLabel = 'Popular Suggestions',
    disableInternalFilter = false,
    showValueBadge = true
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [inputValue, setInputValue] = useState(() => {
        // Prefer initialLabel on mount if it exists
        if (initialLabel) return initialLabel;
        return initialValue || '';
    });
    const [filteredOptions, setFilteredOptions] = useState<any[]>([]);
    const [highlightedIndex, setHighlightedIndex] = useState(-1);
    const wrapperRef = useRef<HTMLDivElement>(null);

    const getDisplayValue = (option: any) => {
        if (!option) return '';
        if (displayFormat === 'city-code') {
            return `${option[labelKey]} (${option[valueKey]})`;
        }
        return option[labelKey];
    };

    useEffect(() => {
        // Sync with parent state changes
        if (initialValue) {
            const initialOption = options.find(opt => opt[valueKey] === initialValue);
            if (initialOption) {
                setInputValue(getDisplayValue(initialOption));
            } else if (initialLabel) {
                setInputValue(initialLabel);
            } else {
                setInputValue(initialValue);
            }
        }
    }, [initialValue, initialLabel, valueKey]); // Removed 'options' to prevent reset while typing/searching

    useEffect(() => {
        if (disableInternalFilter) {
            setFilteredOptions(options.slice(0, 10));
        }
    }, [options, disableInternalFilter]);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const searchTimeout = useRef<NodeJS.Timeout>();

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setInputValue(value);
        setIsOpen(true);

        if (searchTimeout.current) clearTimeout(searchTimeout.current);

        // 🎯 MakeMyTrip Requirement: 300ms debounce + 2 character trigger
        searchTimeout.current = setTimeout(() => {
            if (onSearchTermChange && (value.length >= 2 || value.length === 0)) {
                onSearchTermChange(value);
            }

            if (!disableInternalFilter) {
                const filtered = options.filter(opt =>
                    opt[labelKey].toLowerCase().includes(value.toLowerCase()) ||
                    (subLabelKey && opt[subLabelKey]?.toLowerCase().includes(value.toLowerCase())) ||
                    opt[valueKey].toLowerCase().includes(value.toLowerCase())
                );
                setFilteredOptions(filtered.slice(0, 10));
            }
        }, 300);

        setHighlightedIndex(-1);
    };

    const handleSelect = (option: any) => {
        setInputValue(getDisplayValue(option));
        onSelect(option[valueKey]);
        setIsOpen(false);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'ArrowDown') {
            setHighlightedIndex(prev => (prev < filteredOptions.length - 1 ? prev + 1 : prev));
        } else if (e.key === 'ArrowUp') {
            setHighlightedIndex(prev => (prev > 0 ? prev - 1 : prev));
        } else if (e.key === 'Enter') {
            if (highlightedIndex >= 0) {
                handleSelect(filteredOptions[highlightedIndex]);
            }
            e.preventDefault();
        }
    };

    return (
        <div ref={wrapperRef} className={`relative ${className}`}>
            <div className="relative">
                {icon && (
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-600 transition-colors">
                        {icon}
                    </div>
                )}
                <input
                    type="text"
                    className={`w-full p-4 ${icon ? 'pl-14' : ''} bg-white border border-slate-200 rounded-2xl text-slate-800 font-bold text-lg focus:ring-4 focus:ring-blue-50 focus:border-blue-400 transition-all placeholder:text-slate-400 placeholder:font-normal outline-none ${inputClassName}`}
                    placeholder={placeholder}
                    value={inputValue}
                    onChange={handleInputChange}
                    onFocus={() => {
                        setIsOpen(true);
                        // Trigger remote search when configured
                        if (onSearchTermChange) {
                            onSearchTermChange(inputValue);
                        }
                        if (!disableInternalFilter) {
                            const filtered = options.filter(opt =>
                                opt[labelKey].toLowerCase().includes(inputValue.toLowerCase()) ||
                                opt[valueKey].toLowerCase().includes(inputValue.toLowerCase())
                            );
                            setFilteredOptions(filtered.slice(0, 10));
                        }
                    }}
                    onKeyDown={handleKeyDown}
                />
            </div>

            {isOpen && (inputValue.length > 0 || filteredOptions.length > 0) && (
                <ul className={`absolute z-[60] w-full mt-2 bg-white border border-slate-100 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.15)] max-h-72 overflow-y-auto overflow-x-hidden animate-in fade-in zoom-in-95 duration-200 ${dropdownClassName}`}>
                    <div className="p-2 text-[10px] font-black uppercase tracking-widest text-slate-400 border-b border-slate-50 mb-1 px-4">
                        {suggestionLabel}
                    </div>
                    
                    {filteredOptions.length > 0 ? (
                        filteredOptions.map((option, index) => (
                            <li
                                key={option[valueKey] + index}
                                className={`px-4 py-3 cursor-pointer transition-all ${
                                    index === highlightedIndex ? 'bg-blue-50' : 'hover:bg-slate-50'
                                }`}
                                onClick={() => handleSelect(option)}
                            >
                                <div className="flex justify-between items-center gap-4">
                                    <div className="flex items-center gap-3 overflow-hidden">
                                        <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                                            <div className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                                        </div>
                                        <div className="overflow-hidden">
                                            <div className="font-extrabold text-slate-800 truncate">{option[labelKey]}</div>
                                            {subLabelKey && (
                                                <div className="text-xs text-slate-500 truncate">{option[subLabelKey]}</div>
                                            )}
                                        </div>
                                    </div>
                                    {showValueBadge && (
                                        <div className="text-sm font-black text-blue-600 bg-blue-50 px-3 py-1.5 rounded-lg shrink-0 border border-blue-100/50 shadow-sm">
                                            {option[valueKey]}
                                        </div>
                                    )}
                                </div>
                            </li>
                        ))
                    ) : (
                        <div className="px-4 py-8 text-center">
                            <div className="text-sm font-bold text-slate-400">No destinations found</div>
                            <div className="text-[10px] uppercase tracking-wide text-slate-400 mt-1">Try a different city name</div>
                        </div>
                    )}
                </ul>
            )}
        </div>
    );
};
