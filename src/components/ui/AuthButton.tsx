import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { LogIn, UserPlus } from "lucide-react";

interface AuthButtonProps {
  variant: "login" | "signup";
  className?: string;
}

const AuthButton = ({ variant, className = "" }: AuthButtonProps) => {
  const isLogin = variant === "login";
  
  return (
    <Link to={isLogin ? "/login" : "/signup"}>
      <motion.button
        className={`
          group relative inline-flex items-center justify-center gap-2 overflow-hidden
          rounded-lg px-5 py-2.5 text-sm font-semibold transition-all duration-300
          ${isLogin 
            ? "border border-border bg-background text-foreground hover:border-accent/50" 
            : "bg-accent text-accent-foreground shadow-accent"
          }
          ${className}
        `}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
      >
        {/* Animated background gradient for signup */}
        {!isLogin && (
          <motion.div
            className="absolute inset-0 bg-gradient-to-r from-accent via-primary to-accent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            initial={false}
            animate={{
              backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"],
            }}
            transition={{
              duration: 3,
              repeat: Infinity,
              ease: "linear",
            }}
            style={{ backgroundSize: "200% 200%" }}
          />
        )}
        
        {/* Shimmer effect */}
        <motion.div
          className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent"
          animate={{
            translateX: ["-100%", "100%"],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            repeatDelay: 3,
            ease: "easeInOut",
          }}
        />
        
        {/* Hover glow for login button */}
        {isLogin && (
          <motion.div
            className="absolute inset-0 rounded-lg opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            style={{
              background: "radial-gradient(circle at center, hsl(var(--accent) / 0.1) 0%, transparent 70%)",
            }}
          />
        )}
        
        {/* Icon with animation */}
        <motion.span
          className="relative z-10"
          initial={false}
          whileHover={{
            rotate: isLogin ? [0, -10, 10, 0] : [0, 10, -10, 0],
            transition: { duration: 0.4 }
          }}
        >
          {isLogin ? (
            <LogIn className="h-4 w-4" />
          ) : (
            <UserPlus className="h-4 w-4" />
          )}
        </motion.span>
        
        {/* Text with underline animation on hover */}
        <span className="relative z-10">
          <span className="relative">
            {isLogin ? "Login" : "Sign Up"}
            <motion.span
              className="absolute bottom-0 left-0 h-0.5 w-0 bg-current transition-all duration-300 group-hover:w-full"
            />
          </span>
        </span>
        
        {/* Particle burst effect on hover for signup */}
        {!isLogin && (
          <motion.div
            className="absolute inset-0 z-0"
            initial="hidden"
            whileHover="visible"
          >
            {[...Array(6)].map((_, i) => (
              <motion.span
                key={i}
                className="absolute h-1 w-1 rounded-full bg-accent-foreground/60"
                style={{
                  left: "50%",
                  top: "50%",
                }}
                variants={{
                  hidden: { 
                    x: 0, 
                    y: 0, 
                    opacity: 0,
                    scale: 0 
                  },
                  visible: {
                    x: Math.cos((i * 60 * Math.PI) / 180) * 20,
                    y: Math.sin((i * 60 * Math.PI) / 180) * 15,
                    opacity: [0, 1, 0],
                    scale: [0, 1, 0],
                    transition: {
                      duration: 0.5,
                      delay: i * 0.05,
                    },
                  },
                }}
              />
            ))}
          </motion.div>
        )}
        
        {/* Border animation for login */}
        {isLogin && (
          <motion.span
            className="absolute inset-0 rounded-lg border-2 border-transparent"
            whileHover={{
              borderColor: ["transparent", "hsl(var(--accent))", "transparent"],
              transition: { duration: 1.5, repeat: Infinity }
            }}
          />
        )}
      </motion.button>
    </Link>
  );
};

export default AuthButton;
