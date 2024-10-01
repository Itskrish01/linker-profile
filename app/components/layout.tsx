export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-r from-lightSecondary to-light dark:from-darkPrimary dark:to-dark p-4 relative">
      <img
        src="./logo.png"
        className="mb-4 sm:h-32 h-20"
        alt="Linker profile"
      />
      {children}

      <div className="absolute bottom-4 right-4">
        <a
          href="https://buymeacoffee.com/itskrish01"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center space-x-2 bg-yellow-400 hover:bg-yellow-300 text-gray-900 font-bold py-2 px-4 rounded-full shadow-lg transition-all duration-300 hover:scale-105"
        >
          <img
            className="h-6 w-auto"
            src="/images/coffee.png"
            alt="coffee icon"
          />
          <span>Buy Me a Coffee</span>
        </a>
      </div>
    </div>
  );
}
