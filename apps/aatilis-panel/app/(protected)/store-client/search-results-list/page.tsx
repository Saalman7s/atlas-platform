'use client';

import { Container } from '@atlas/ui';
import { SearchResultsListContent } from '@/app/(protected)/store-client/search-results-list/content';

export default function SearchResultsListPage() {
  return (
    <Container>
      <SearchResultsListContent />
    </Container>
  );
}
