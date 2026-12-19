import { StorefrontProviders } from '@/components/storefront/storefront-providers';
import { StorefrontFrame } from '@/components/storefront/storefront-frame';
import { NewsHomeView } from '@/components/news/news-home';
import { newsDemoArticles, newsDemoConfig } from '@/lib/storefront/news-demo-fixture';

export default function DemoNewsHomePage() {
  return (
    <StorefrontProviders>
      <StorefrontFrame config={newsDemoConfig} activeNav="home">
        <NewsHomeView
          config={newsDemoConfig}
          articles={newsDemoArticles}
          breakingHeadline={newsDemoConfig.news?.breakingHeadline}
        />
      </StorefrontFrame>
    </StorefrontProviders>
  );
}