import PortraitGuide from "./PortraitGuide";
import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import HomePage from "./HomePage";
import AboutPage from "./AboutPage";
import BabyFacePage from "./BabyFacePage";
import BatchPage from "./BatchPage";
import PlatesPage from "./PlatesPage";
import BrushPage from "./BrushPage";
import ContactPage from "./ContactPage";
import CookiesPage from "./CookiesPage";
import FamilyPhotoGuide from "./FamilyPhotoGuide";
import LoginPage from "./LoginPage";
import MosaicPage from "./MosaicPage";
import PricingPage from "./PricingPage";
import PrivacyPage from "./PrivacyPage";
import RefundPage from "./RefundPage";
import RefundsPage from "./RefundsPage";
import ExifPage from "./ExifPage";
import TermsPage from "./TermsPage";

// AUTO-COMPOSED by the per-route native authoring pass — entries are
// merged per route from each accepted patch; hand edits are overwritten.
// An unregistered route renders the deterministic composition.

export type NativeRouteProps = {
  route: Route;
  content: PageContent;
  config: SiteConfig;
};

export const nativeRoutes: Record<string, ComponentType<NativeRouteProps>> = {
  "/": HomePage,
  "/new-page/": PortraitGuide,
  "/about/": AboutPage,
  "/ai-baby-face-generator/": BabyFacePage,
  "/batch-face-blur/": BatchPage,
  "/blur-license-plate/": PlatesPage,
  "/blur-part-of-image/": BrushPage,
  "/contact/": ContactPage,
  "/cookies/": CookiesPage,
  "/guides/check-group-photos/": FamilyPhotoGuide,
  "/guides/check-photo-location/": FamilyPhotoGuide,
  "/guides/blurred-face/": FamilyPhotoGuide,
  "/login/": LoginPage,
  "/pixel-face-blur/": MosaicPage,
  "/pixelate-face/": MosaicPage,
  "/pricing/": PricingPage,
  "/privacy/": PrivacyPage,
  "/refund/": RefundPage,
  "/refunds/": RefundsPage,
  "/remove-exif-data/": ExifPage,
  "/terms/": TermsPage,
};

