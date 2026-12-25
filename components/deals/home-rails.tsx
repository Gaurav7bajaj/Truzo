import { OfferRail } from "@/components/deals/offer-rail";
import { RailCard } from "@/components/deals/rail-card";
import { formatDealPrice } from "@/lib/format";
import type { Shop } from "@/lib/home-offers";
import { startOfIndiaDay } from "@/lib/offer-rules";
import styles from "./urgency-home.module.css";

function percentLabel(percent: number) {
  const rounded = Math.round(percent);
  return Math.abs(percent - rounded) < 0.05 ? `${rounded}%` : `${percent.toFixed(1)}%`;
}

export function HomeRails({ shop, serverNow }: { shop: Shop; serverNow: number }) {
  const budget = shop.rails.budget ?? [];
  const drops = shop.rails.drops;
  const dropBadge =
    drops.length > 0 && drops.every((offer) => offer.percent >= 25)
      ? "25%+ OFF"
      : drops[0]
        ? `UP TO ${percentLabel(drops[0].percent)} OFF`
        : "PRICE DROPS";

  return (
    <>
      {budget.length ? (
        <OfferRail
          id="budget"
          title={
            <>
              Top deals <em className={styles.display}>in your budget</em>
            </>
          }
          badge="YOUR BRIEF"
          badgeColor="#8A6A12"
          count={budget.length}
        >
          {budget.map((offer) => (
            <RailCard key={offer.id} offer={offer} color="#8A6A12" flag="IN BUDGET" />
          ))}
        </OfferRail>
      ) : null}
      <OfferRail
        id="unseen"
        title={
          <>
            Deals you have <em className={styles.display}>never seen before</em>
          </>
        }
        badge="NEW TODAY"
        badgeColor="#24382F"
        count={shop.rails.unseen.length}
      >
        {shop.rails.unseen.map((offer) => (
          <RailCard key={offer.id} offer={offer} color="#24382F" flag="NEW" kind="unseen" />
        ))}
      </OfferRail>
      <OfferRail
        id="drops"
        title={
          <>
            Biggest <em className={styles.display}>price drops</em>
          </>
        }
        badge={dropBadge}
        badgeColor="#9A3F1E"
        count={drops.length}
      >
        {drops.map((offer) => (
          <RailCard
            key={offer.id}
            offer={offer}
            color="#9A3F1E"
            flag={offer.lowest ? "LOWEST EVER" : offer.dropAt >= startOfIndiaDay(serverNow) ? "DROPPED TODAY" : "DROPPED"}
            kind="drops"
          />
        ))}
      </OfferRail>
      <OfferRail
        id="gifts"
        title={
          <>
            Homes that come with <em className={styles.display}>free Samsung products</em>
          </>
        }
        badge={shop.gift ? `UP TO ${formatDealPrice(shop.gift.giftValue)}` : "SAMSUNG"}
        badgeColor="#17140E"
        count={shop.rails.gifts.length}
      >
        {shop.rails.gifts.map((offer) => (
          <RailCard key={offer.id} offer={offer} color="#17140E" flag="SAMSUNG" kind="gifts" />
        ))}
      </OfferRail>
      <OfferRail
        id="luxury"
        title={
          <>
            Luxury <em className={styles.display}>flash sale</em>
          </>
        }
        badge="ENDS TONIGHT"
        badgeColor="#8A6A12"
        count={shop.rails.flash.length}
      >
        {shop.rails.flash.map((offer) => (
          <RailCard key={offer.id} offer={offer} color="#8A6A12" flag="FLASH" kind="flash" />
        ))}
      </OfferRail>
    </>
  );
}
