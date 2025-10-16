
import React, { useState, useEffect, useRef } from 'react';
import { Todo } from './types';
import Header from './components/Header';
import AddTodoForm from './components/AddTodoForm';
import TodoList from './components/TodoList';

const App: React.FC = () => {
  const [todos, setTodos] = useState<Todo[]>(() => {
    try {
      const localTodos = window.localStorage.getItem('todos');
      return localTodos ? JSON.parse(localTodos) : [];
    } catch (error) {
      console.error("Error reading todos from localStorage", error);
      return [];
    }
  });

  const [saveStatus, setSaveStatus] = useState<'idle' | 'success'>('idle');
  const [loadStatus, setLoadStatus] = useState<'idle' | 'success'>('idle');
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem('todos', JSON.stringify(todos));
    } catch (error) {
      console.error("Error writing todos to localStorage", error);
    }
  }, [todos]);

  const playCompletionSound = () => {
    if (!audioContextRef.current && typeof window !== 'undefined') {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    
    const audioContext = audioContextRef.current;
    if (!audioContext) return;

    if (audioContext.state === 'suspended') {
      audioContext.resume();
    }

    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(880, audioContext.currentTime);
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.15);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.15);
  };


  const addTodo = (data: { text: string; notes?: string; date?: string }) => {
    const newTodo: Todo = {
      id: Date.now(),
      text: data.text,
      completed: false,
      notes: data.notes,
      date: data.date,
    };
    setTodos([newTodo, ...todos]);
  };

  const toggleTodo = (id: number) => {
    const todoToToggle = todos.find(todo => todo.id === id);
    if (todoToToggle && !todoToToggle.completed) {
      playCompletionSound();
    }

    setTodos(
      todos.map((todo) =>
        todo.id === id ? { ...todo, completed: !todo.completed } : todo
      )
    );
  };

  const deleteTodo = (id: number) => {
    setTodos(todos.filter((todo) => todo.id !== id));
  };

  const clearCompleted = () => {
    setTodos(todos.filter((todo) => !todo.completed));
  };

  const handleSave = () => {
     try {
        const dataStr = JSON.stringify(todos, null, 2);
        const blob = new Blob([dataStr], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'DATALIST';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        setSaveStatus('success');
        setTimeout(() => setSaveStatus('idle'), 2000);
      } catch (error) {
        console.error("Failed to save data", error);
        alert("Errore durante il salvataggio dei dati.");
      }
  };

  const handleLoadClick = () => {
    fileInputRef.current?.click();
  };


  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const text = e.target?.result as string;
            const loadedTodos = JSON.parse(text);
            if (Array.isArray(loadedTodos)) {
                setTodos(loadedTodos);
                setLoadStatus('success');
                setTimeout(() => setLoadStatus('idle'), 2000);
            } else {
                throw new Error("Invalid file format");
            }
        } catch (error) {
            console.error("Failed to load or parse file", error);
            alert("Errore: impossibile caricare il file. Assicurati che sia un file DATALIST valido.");
        }
    };
    reader.onerror = () => {
        console.error("Failed to read file", reader.error);
        alert("Errore durante la lettura del file.");
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const completedCount = todos.filter(todo => todo.completed).length;

  return (
    <div className="min-h-screen flex items-start justify-center p-4 sm:p-6 lg:p-8 font-sans">
      <div className="w-full max-w-2xl mx-auto">
        <Header />
        <main className="bg-white/70 dark:bg-gray-800/50 p-6 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 backdrop-blur-sm">
          <AddTodoForm addTodo={addTodo} />
          <div className="mt-6">
            <TodoList
              todos={todos}
              toggleTodo={toggleTodo}
              deleteTodo={deleteTodo}
            />
          </div>
           {todos.length > 0 && (
            <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700 flex justify-between items-center text-sm text-gray-500 dark:text-gray-400">
              <span>
                {completedCount} di {todos.length} completati
              </span>
              <button
                onClick={clearCompleted}
                className="text-cyan-600 hover:text-cyan-800 dark:text-cyan-400 dark:hover:text-cyan-300 font-medium transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={completedCount === 0}
              >
                Pulisci completati
              </button>
            </div>
          )}
          
          <div className="mt-8 pt-4 border-t border-gray-200 dark:border-gray-700">
            <h3 className="text-center text-yellow-600 dark:text-yellow-400 font-semibold mb-4">Gestione Dati</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
               <button
                  onClick={handleSave}
                  className={`px-4 py-2 text-white font-semibold rounded-lg shadow-md focus:outline-none focus:ring-2 focus:ring-offset-2 transition-all duration-300 ${
                    saveStatus === 'success' 
                    ? 'bg-green-500' 
                    : 'bg-blue-500 hover:bg-blue-600 focus:ring-blue-400'
                  }`}
                >
                  {saveStatus === 'success' ? 'Salvato!' : 'Salva Dati'}
                </button>
                 <button
                  onClick={handleLoadClick}
                  className={`px-4 py-2 text-white font-semibold rounded-lg shadow-md focus:outline-none focus:ring-2 focus:ring-offset-2 transition-all duration-300 ${
                    loadStatus === 'success'
                    ? 'bg-green-500'
                    : 'bg-gray-500 hover:bg-gray-600 focus:ring-gray-400'
                  }`}
                >
                  {loadStatus === 'success' ? 'Caricato!' : 'Carica Dati'}
                </button>
                <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="text/plain,.json,.datalist" />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default App;
