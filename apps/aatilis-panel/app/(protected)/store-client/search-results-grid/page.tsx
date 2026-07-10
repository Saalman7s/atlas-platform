'use client';

import { Container } from '@atlas/ui';
import { SearchResultsGridContent } from '@/app/(protected)/store-client/search-results-grid/content';

export default function SearchResultsGridPage() {
  return (
    <Container>
      <SearchResultsGridContent />
    </Container>
  );
}
