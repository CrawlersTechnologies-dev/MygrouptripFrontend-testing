import { useState } from "react";
import {
  Flame,
  Building2,
  Users2,
  ChevronDown,
} from "lucide-react";

export default function TripModelSelector() {
  const [tripModel, setTripModel] = useState("all");
  const [isOperatorDropdownOpen, setIsOperatorDropdownOpen] =
    useState(false);

  return (
    <div className="w-full">

      {/* ===================================================== */}
      {/* TRIP MODEL SELECTOR                                   */}
      {/* ===================================================== */}

      <div
        className="
          flex
          items-center
          justify-center
          gap-2
          border-slate-200
          dark:border-slate-800
          w-full
        "
      >

        {/* ================================================= */}
        {/* ALL DEPARTURES + DROPDOWN                         */}
        {/* ================================================= */}

        <div className="relative">

          <div className="flex items-stretch justify-start items-start">

            {/* --------------------------------------------- */}
            {/* ALL DEPARTURES BUTTON                         */}
            {/* --------------------------------------------- */}

            <button
              type="button"
              onClick={() => {
                setTripModel("all");
                setIsOperatorDropdownOpen(false);
              }}
              className={`
                btn
                btn-sm
                flex
                items-center
                gap-2
                whitespace-nowrap
                rounded-l-full
                rounded-r-none
              
                ${tripModel === "all"
                  ? "btn-primary shadow-md"
                  : "btn-secondary text-slate-700 dark:text-slate-200"
                }
              `}
            >
              {/* <Flame className="w-3.5 h-3.5 shrink-0" /> */}

              <span>
                Departures
              </span>
            </button>


            {/* --------------------------------------------- */}
            {/* DROPDOWN ARROW                                */}
            {/* --------------------------------------------- */}

            <button
              type="button"
              aria-label="Show trip options"
              onClick={() =>
                setIsOperatorDropdownOpen(
                  (previous) => !previous
                )
              }
              className={`
                btn
                btn-sm
                flex
                items-center
                justify-center
               
                rounded-l-none
                rounded-r-full
                border-l
                border-white/20
            
                ${tripModel === "all"
                  ? "btn-primary shadow-md"
                  : "btn-secondary text-slate-700 dark:text-slate-200"
                }
              `}
            >
              <ChevronDown
                className={`
                  w-4
                  h-4
                  transition-transform
                  duration-200
                  ${isOperatorDropdownOpen
                    ? "rotate-180"
                    : "rotate-0"
                  }
                `}
              />
            </button>

          </div>


          {/* ================================================= */}
          {/* TOUR OPERATOR DROPDOWN                            */}
          {/* ================================================= */}

          {isOperatorDropdownOpen && (
            <div
              className="
                absolute
                top-full
                left-0
                mt-2
                z-50
                min-w-[240px]
                rounded-2xl
                border
                border-slate-200
                dark:border-slate-700
                bg-white
                dark:bg-slate-900
                shadow-xl
                p-1.5
                overflow-hidden
              "
            >

              <button
                type="button"
                onClick={() => {
                  setTripModel("operator");
                  setIsOperatorDropdownOpen(false);
                }}
                className="
                  group
                  w-full
                  flex
                  items-center
                  gap-3
                  px-3
                  py-3
                  rounded-xl
                  text-left
                  text-sm
                  font-medium
                  text-slate-700
                  dark:text-slate-200
                  hover:bg-slate-100
                  dark:hover:bg-slate-800
                  transition-all
                  duration-200
                "
              >

                {/* Icon */}
                <div
                  className="
                    flex
                    items-center
                    justify-center
                    w-5
                    h-5
                    rounded-xl
                    bg-slate-100
                    dark:bg-slate-800
                    group-hover:bg-slate-200
                    dark:group-hover:bg-slate-700
                    transition-colors
                  "
                >
                  <Building2 className="w-4 h-4" />
                </div>

                {/* Text */}
                <div className="flex flex-col min-w-0">

                  <span className="font-semibold">
                    Tour Packages
                  </span>

                  <span
                    className="
                      text-xs
                      text-slate-400
                      dark:text-slate-500
                      mt-0.5
                    "
                  >
                    Explore operator trips
                  </span>

                </div>

              </button>

            </div>
          )}

        </div>


        {/* ================================================= */}
        {/* COMMUNITY TRIPS                                   */}
        {/* ================================================= */}

        <button
          type="button"
          onClick={() => {
            setTripModel("community");
            setIsOperatorDropdownOpen(false);
          }}
          className={`
            btn
            btn-sm
            btn-pill
            flex
            items-center
            gap-2
            whitespace-nowrap
            transition-all
            duration-200
            ${tripModel === "community"
              ? "btn-community shadow-md"
              : "btn-secondary text-slate-700 dark:text-slate-200"
            }
          `}
        >
          <Users2 className="w-3.5 h-3.5 shrink-0" />

          <span>
            Community
          </span>
        </button>

      </div>


      {/* ===================================================== */}
      {/* TRIP CONTENT                                          */}
      {/* ===================================================== */}

      <div className="w-full">

        {/* ALL DEPARTURES */}
        {tripModel === "all" && (
          <div>
            {/* Your All Departures content */}
          </div>
        )}


        {/* TOUR OPERATOR */}
        {tripModel === "operator" && (
          <div>
            {/* Your Tour Packages content */}
          </div>
        )}


        {/* COMMUNITY */}
        {tripModel === "community" && (
          <div>
            {/* Your Community Trips content */}
          </div>
        )}

      </div>

    </div>
  );
}