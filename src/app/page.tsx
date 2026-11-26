"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import ThreeDCard from "@/components/ui/ThreeDCard";
import SpotlightCard from "@/components/ui/SpotlightCard";
import MovingBorder from "@/components/ui/MovingBorder";
import MagneticButton from "@/components/ui/MagneticButton";
import SlideButton from "@/components/ui/SlideButton";

interface CarItem {
  name: string;
  price: string;
  image: string;
  specs: string;
}

const DEFAULT_SHOWROOM_FLEET: CarItem[] = [
  {
    name: "Rolls-Royce Ghost Black Badge",
    price: "$462,400",
    image: "/images/cars/rolls-royce.jpg",
    specs: "6.75L Twin-Turbo V12 · 563 HP · Starlight Headliner",
  },
  {
    name: "Ferrari SF90 Stradale Assetto Fiorano",
    price: "$525,000",
    image: "/images/cars/ferrari.jpg",
    specs: "4.0L Twin-Turbo V8 + Triple Electric Motors · 986 HP",
  },
  {
    name: "Bentley Continental GT Speed W12",
    price: "$302,000",
    image: "/images/cars/bentley.jpg",
    specs: "6.0L Twin-Turbo W12 · 650 HP · Rotating Display",
  },
  {
    name: "Mercedes-Maybach S 680",
    price: "$240,000",
    image: "/images/cars/maybach.jpg",
    specs: "6.0L Bi-Turbo Handcrafted V12 · 621 HP",
  },
  {
    name: "Lamborghini Urus Performante",
    price: "$230,000",
    image: "/images/cars/urus.jpg",
    specs: "4.0L Twin-Turbo V8 · 657 HP · Akrapovič Titanium",
  },
  {
    name: "Cadillac Escalade-V",
    price: "$150,000",
    image: "/images/cars/escalade.jpg",
    specs: "6.2L Supercharged V8 · 682 HP · 38-Inch OLED",
  },
];

export default function HomePage() {
  const heroRef = useRef<HTMLElement>(null);
  const heroBgRef = useRef<HTMLDivElement>(null);
  const heroTextRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoMissing, setVideoMissing] = useState(false);
  const [fleet, setFleet] = useState<CarItem[]>(DEFAULT_SHOWROOM_FLEET);

  useEffect(() => {
    fetch("/api/vehicles?type=car", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.vehicles) && data.vehicles.length > 0) {
          const mapped: CarItem[] = data.vehicles.slice(0, 6).map(
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (v: any) => ({
              name: v.name,
              price: `$${Number(v.price).toLocaleString()}`,
              image: v.image || "/images/cars/maybach.jpg",
              specs: `${v.specs?.engine || "Bespoke V12"} · ${v.specs?.horsepower || "600 HP"}`,
            })
          );
          setFleet(mapped);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    // Initialize Lenis smooth scroll synchronized with GSAP ScrollTrigger
    const lenis = new Lenis({
      lerp: 0.08,
      smoothWheel: true,
    });

    lenis.on("scroll", ScrollTrigger.update);

    const tickerFn = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tickerFn);
    gsap.ticker.lagSmoothing(0);

    const video = videoRef.current;
    const heroSection = heroRef.current;
    let scrollTriggerInstance: ScrollTrigger | null = null;

    const handleVideoError = () => {
      console.warn(
        "[VEYLORA] Video file /videos/hero.mp4 is missing. Falling back to poster image /videos/hero-poster.jpg."
      );
      setVideoMissing(true);
    };

    const setupVideoScroll = () => {
      if (!video || !heroSection) return;
      const duration = video.duration;
      if (!duration || Number.isNaN(duration)) return;

      scrollTriggerInstance = ScrollTrigger.create({
        trigger: heroSection,
        start: "top top",
        end: "bottom top",
        scrub: true,
        onUpdate: (self) => {
          gsap.to(video, {
            currentTime: self.progress * duration,
            duration: 0.1,
            ease: "none",
            overwrite: true,
          });
        },
      });
    };

    if (video) {
      video.addEventListener("error", handleVideoError);
      if (video.readyState >= 1) {
        setupVideoScroll();
      } else {
        video.addEventListener("loadedmetadata", setupVideoScroll);
      }
    }

    // Cinematic GSAP Hero Parallax Zoom + Text Entrance
    if (heroBgRef.current && heroRef.current) {
      gsap.fromTo(
        heroBgRef.current,
        { scale: 1.0 },
        {
          scale: 1.18,
          ease: "none",
          scrollTrigger: {
            trigger: heroRef.current,
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        }
      );
    }

    if (heroTextRef.current) {
      gsap.fromTo(
        heroTextRef.current.children,
        { y: 30, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.9,
          stagger: 0.15,
          ease: "power3.out",
        }
      );
    }

    if (gridRef.current) {
      gsap.fromTo(
        gridRef.current.children,
        { y: 40, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.7,
          stagger: 0.12,
          ease: "power2.out",
          scrollTrigger: {
            trigger: gridRef.current,
            start: "top 85%",
          },
        }
      );
    }

    return () => {
      if (video) {
        video.removeEventListener("error", handleVideoError);
        video.removeEventListener("loadedmetadata", setupVideoScroll);
      }
      if (scrollTriggerInstance) {
        scrollTriggerInstance.kill();
      }
      gsap.ticker.remove(tickerFn);
      lenis.destroy();
    };
  }, []);

  return (
    <main className="bg-[#080809] text-white min-h-screen">
      {/* FULL-SCREEN VIDEO SCROLL HERO SECTION (GSAP + ScrollTrigger + Lenis ONLY) */}
      <section
        ref={heroRef}
        className="relative h-screen w-full flex flex-col items-center justify-center text-center px-6 overflow-hidden border-b border-[#D4AF37]/20"
      >
        <div ref={heroBgRef} className="absolute inset-0 z-0 will-change-transform">
          {!videoMissing ? (
            <video
              ref={videoRef}
              src="/videos/hero.mp4"
              poster="/videos/hero-poster.jpg"
              muted
              playsInline
              preload="metadata"
              onError={() => {
                console.warn(
                  "[VEYLORA] /videos/hero.mp4 missing. Displaying /videos/hero-poster.jpg."
                );
                setVideoMissing(true);
              }}
              className="w-full h-full object-cover opacity-55"
            />
          ) : (
            <img
              src="/videos/hero-poster.jpg"
              alt="VEYLORA Beverly Hills Flagship Poster"
              className="w-full h-full object-cover opacity-55"
            />
          )}
          <div className="absolute inset-0 bg-[#080809]/55" />
        </div>

        <div ref={heroTextRef} className="relative z-10 max-w-4xl mx-auto py-24 space-y-8">
          <div className="inline-block border border-[#D4AF37] px-5 py-2 text-xs font-semibold tracking-[0.25em] text-[#D4AF37] uppercase">
            Rolls-Royce Ghost Black Badge — $462,400
          </div>

          <h1 className="font-display text-5xl sm:text-7xl font-bold tracking-tight text-white">
            VEYLORA Beverly Hills
          </h1>

          <p className="text-neutral-300 text-lg sm:text-xl font-light tracking-wide max-w-2xl mx-auto">
            445 N Canon Drive. An architectural sanctuary for bespoke V12 commissions and private test drives.
          </p>

          <div className="pt-4 flex flex-wrap items-center justify-center gap-4">
            <a href="#collection">
              <MagneticButton type="button">Explore Collection</MagneticButton>
            </a>
            <SlideButton href="/test-drive">Commission Test Drive</SlideButton>
          </div>
        </div>
      </section>

      {/* CAR GRID — ThreeDCard + SpotlightCard */}
      <section id="collection" className="max-w-6xl mx-auto px-6 py-32">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <span className="text-xs font-mono uppercase tracking-[0.3em] text-[#D4AF37] block mb-3">
            Beverly Hills Flagship Collection
          </span>
          <h2 className="font-display text-4xl sm:text-5xl font-bold text-white">
            Curated Sovereign Fleet
          </h2>
        </div>

        <div ref={gridRef} className="grid grid-cols-1 md:grid-cols-3 gap-10">
          {fleet.map((car) => (
            <MovingBorder key={car.name} containerClassName="h-full" className="h-full">
              <SpotlightCard className="h-full">
                <ThreeDCard className="h-full flex flex-col justify-between">
                  <div>
                    <div className="aspect-[16/10] bg-[#080809] border border-[#D4AF37]/25 mb-6 overflow-hidden">
                      <img
                        src={car.image}
                        alt={car.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="font-display text-xl font-bold text-white mb-2">
                      {car.name} - <span className="text-[#D4AF37]">{car.price}</span>
                    </div>
                    <p className="text-xs text-neutral-400 mb-6">{car.specs}</p>
                  </div>

                  <Link href="/test-drive" className="block w-full">
                    <MagneticButton type="button" className="w-full">
                      Book Test Drive
                    </MagneticButton>
                  </Link>
                </ThreeDCard>
              </SpotlightCard>
            </MovingBorder>
          ))}
        </div>
      </section>

      {/* CALL TO ACTION */}
      <section className="border-t border-[#D4AF37]/20 py-32 text-center px-6">
        <div className="max-w-2xl mx-auto space-y-8">
          <h2 className="font-display text-4xl sm:text-5xl font-bold text-white">
            Ready to Experience Luxury?
          </h2>
          <p className="text-neutral-400 text-sm tracking-wide">
            Reserve your private appointment for the Rolls-Royce Ghost Black Badge ($462,400) at our Beverly Hills showroom.
          </p>
          <div>
            <Link href="/test-drive">
              <MagneticButton type="button">Book Test Drive</MagneticButton>
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
